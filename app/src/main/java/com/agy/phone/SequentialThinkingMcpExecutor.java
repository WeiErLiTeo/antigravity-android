package com.agy.phone;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * In-process Java implementation of @modelcontextprotocol/server-sequential-thinking.
 * Runs inside PhoneMcpServer (/mcp/sequential-thinking) with zero extra Node processes.
 */
public final class SequentialThinkingMcpExecutor {

    private static final int MAX_HISTORY = 256;

    private final Object lock = new Object();
    private final List<JSONObject> thoughtHistory = new ArrayList<>();
    private final Map<String, List<JSONObject>> branches = new LinkedHashMap<>();

    public static JSONArray buildToolSchemas() throws Exception {
        JSONObject props = new JSONObject();
        props.put("thought", new JSONObject()
                .put("type", "string")
                .put("description", "Your current thinking step"));
        props.put("nextThoughtNeeded", new JSONObject()
                .put("type", "boolean")
                .put("description", "Whether another thought step is needed"));
        props.put("thoughtNumber", new JSONObject()
                .put("type", "integer")
                .put("minimum", 1)
                .put("description", "Current thought number"));
        props.put("totalThoughts", new JSONObject()
                .put("type", "integer")
                .put("minimum", 1)
                .put("description", "Estimated total thoughts needed"));
        props.put("isRevision", new JSONObject()
                .put("type", "boolean")
                .put("description", "Whether this revises previous thinking"));
        props.put("revisesThought", new JSONObject()
                .put("type", "integer")
                .put("minimum", 1)
                .put("description", "Which thought is being reconsidered"));
        props.put("branchFromThought", new JSONObject()
                .put("type", "integer")
                .put("minimum", 1)
                .put("description", "Branching point thought number"));
        props.put("branchId", new JSONObject()
                .put("type", "string")
                .put("description", "Branch identifier"));
        props.put("needsMoreThoughts", new JSONObject()
                .put("type", "boolean")
                .put("description", "If more thoughts are needed"));

        JSONObject inputSchema = new JSONObject()
                .put("type", "object")
                .put("properties", props)
                .put("required", new JSONArray()
                        .put("thought")
                        .put("nextThoughtNeeded")
                        .put("thoughtNumber")
                        .put("totalThoughts"));

        JSONObject tool = new JSONObject()
                .put("name", "sequentialthinking")
                .put("description",
                        "A detailed tool for dynamic and reflective problem-solving through thoughts. "
                                + "Helps analyze problems through a flexible thinking process that can adapt, "
                                + "revise earlier thoughts, and branch into alternative paths.")
                .put("inputSchema", inputSchema);

        return new JSONArray().put(tool);
    }

    public PhoneToolExecutor.ToolResult execute(String toolName, JSONObject args) {
        if (!"sequentialthinking".equals(toolName)) {
            return new PhoneToolExecutor.ToolResult("Unknown sequential-thinking tool: " + toolName, null, true);
        }
        if (args == null) {
            return new PhoneToolExecutor.ToolResult("Missing arguments", null, true);
        }
        try {
            String thought = args.optString("thought", "");
            if (thought.isEmpty()) {
                return new PhoneToolExecutor.ToolResult("Invalid thought: must be a non-empty string", null, true);
            }
            if (!args.has("thoughtNumber") || !args.has("totalThoughts") || !args.has("nextThoughtNeeded")) {
                return new PhoneToolExecutor.ToolResult(
                        "Missing required fields: thoughtNumber, totalThoughts, nextThoughtNeeded", null, true);
            }
            int thoughtNumber = args.optInt("thoughtNumber", 1);
            int totalThoughts = args.optInt("totalThoughts", 1);
            boolean nextThoughtNeeded = args.optBoolean("nextThoughtNeeded", false);
            if (thoughtNumber > totalThoughts) {
                totalThoughts = thoughtNumber;
            }

            String branchId = args.optString("branchId", "").trim();
            int branchFromThought = args.optInt("branchFromThought", 0);

            JSONObject entry = new JSONObject();
            entry.put("thought", thought);
            entry.put("thoughtNumber", thoughtNumber);
            entry.put("totalThoughts", totalThoughts);
            entry.put("nextThoughtNeeded", nextThoughtNeeded);
            if (args.has("isRevision")) entry.put("isRevision", args.optBoolean("isRevision", false));
            if (args.has("revisesThought")) entry.put("revisesThought", args.optInt("revisesThought", 0));
            if (branchFromThought > 0) entry.put("branchFromThought", branchFromThought);
            if (!branchId.isEmpty()) entry.put("branchId", branchId);
            if (args.has("needsMoreThoughts")) entry.put("needsMoreThoughts", args.optBoolean("needsMoreThoughts", false));

            JSONArray branchKeys = new JSONArray();
            int historyLen;
            synchronized (lock) {
                if (thoughtNumber == 1 && !args.optBoolean("isRevision", false) && branchId.isEmpty()
                        && thoughtHistory.size() > 64) {
                    thoughtHistory.clear();
                    branches.clear();
                }
                thoughtHistory.add(entry);
                if (thoughtHistory.size() > MAX_HISTORY) {
                    thoughtHistory.remove(0);
                }
                if (branchFromThought > 0 && !branchId.isEmpty()) {
                    List<JSONObject> list = branches.get(branchId);
                    if (list == null) {
                        list = new ArrayList<>();
                        branches.put(branchId, list);
                    }
                    list.add(entry);
                }
                for (String k : branches.keySet()) {
                    branchKeys.put(k);
                }
                historyLen = thoughtHistory.size();
            }

            JSONObject result = new JSONObject()
                    .put("thoughtNumber", thoughtNumber)
                    .put("totalThoughts", totalThoughts)
                    .put("nextThoughtNeeded", nextThoughtNeeded)
                    .put("branches", branchKeys)
                    .put("thoughtHistoryLength", historyLen);

            return new PhoneToolExecutor.ToolResult(result.toString(2), null, false);
        } catch (Throwable t) {
            return new PhoneToolExecutor.ToolResult("Error in sequentialthinking: " + t.getMessage(), null, true);
        }
    }
}
