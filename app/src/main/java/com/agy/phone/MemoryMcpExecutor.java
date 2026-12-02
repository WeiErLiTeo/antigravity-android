package com.agy.phone;

import android.content.Context;
import android.util.Log;

import com.agy.util.AtomicFileWriter;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * In-process Java implementation of @modelcontextprotocol/server-memory.
 * Runs inside PhoneMcpServer (/mcp/memory) with zero extra Node processes,
 * reading and writing the standard JSONL knowledge graph at ~/.gemini/config/memory.json.
 */
public final class MemoryMcpExecutor {

    private static final String TAG = "MemoryMcp";

    private static final class Entity {
        final String name;
        String entityType;
        final LinkedHashSet<String> observations = new LinkedHashSet<>();

        Entity(String name, String entityType) {
            this.name = name;
            this.entityType = entityType != null ? entityType : "";
        }
    }

    private static final class Relation {
        final String from;
        final String to;
        final String relationType;

        Relation(String from, String to, String relationType) {
            this.from = from;
            this.to = to;
            this.relationType = relationType;
        }

        String key() {
            return from + "\u0000" + relationType + "\u0000" + to;
        }
    }

    private final File storageFile;
    private final Object lock = new Object();

    public MemoryMcpExecutor(Context appContext) {
        File configDir = new File(appContext.getFilesDir(), ".gemini/config");
        this.storageFile = new File(configDir, "memory.json");
    }

    public File getStorageFile() {
        return storageFile;
    }

    public static JSONArray buildToolSchemas() throws Exception {
        JSONArray tools = new JSONArray();

        // 1. create_entities
        JSONObject entityItem = new JSONObject()
                .put("type", "object")
                .put("properties", new JSONObject()
                        .put("name", prop("string", "The name of the entity"))
                        .put("entityType", prop("string", "The type of the entity"))
                        .put("observations", new JSONObject()
                                .put("type", "array")
                                .put("items", new JSONObject().put("type", "string"))
                                .put("description", "An array of observation contents associated with the entity")))
                .put("required", new JSONArray().put("name").put("entityType").put("observations"));
        tools.put(toolSchema("create_entities", "Create multiple new entities in the knowledge graph",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject()
                                .put("entities", new JSONObject().put("type", "array").put("items", entityItem)))
                        .put("required", new JSONArray().put("entities"))));

        // 2. create_relations
        JSONObject relationItem = new JSONObject()
                .put("type", "object")
                .put("properties", new JSONObject()
                        .put("from", prop("string", "The name of the entity where the relation starts"))
                        .put("to", prop("string", "The name of the entity where the relation ends"))
                        .put("relationType", prop("string", "The type of the relation")))
                .put("required", new JSONArray().put("from").put("to").put("relationType"));
        tools.put(toolSchema("create_relations",
                "Create multiple new relations between entities in the knowledge graph. Relations should be in active voice",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject()
                                .put("relations", new JSONObject().put("type", "array").put("items", relationItem)))
                        .put("required", new JSONArray().put("relations"))));

        // 3. add_observations
        JSONObject obsItem = new JSONObject()
                .put("type", "object")
                .put("properties", new JSONObject()
                        .put("entityName", prop("string", "The name of the entity to add the observations to"))
                        .put("contents", new JSONObject()
                                .put("type", "array")
                                .put("items", new JSONObject().put("type", "string"))
                                .put("description", "An array of observation contents to add")))
                .put("required", new JSONArray().put("entityName").put("contents"));
        tools.put(toolSchema("add_observations", "Add new observations to existing entities in the knowledge graph",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject()
                                .put("observations", new JSONObject().put("type", "array").put("items", obsItem)))
                        .put("required", new JSONArray().put("observations"))));

        // 4. delete_entities
        tools.put(toolSchema("delete_entities",
                "Delete multiple entities and their associated relations from the knowledge graph",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject()
                                .put("entityNames", new JSONObject()
                                        .put("type", "array")
                                        .put("items", new JSONObject().put("type", "string"))
                                        .put("description", "An array of entity names to delete")))
                        .put("required", new JSONArray().put("entityNames"))));

        // 5. delete_observations
        JSONObject delObsItem = new JSONObject()
                .put("type", "object")
                .put("properties", new JSONObject()
                        .put("entityName", prop("string", "The name of the entity containing the observations"))
                        .put("observations", new JSONObject()
                                .put("type", "array")
                                .put("items", new JSONObject().put("type", "string"))
                                .put("description", "An array of observations to delete")))
                .put("required", new JSONArray().put("entityName").put("observations"));
        tools.put(toolSchema("delete_observations",
                "Delete specific observations from entities in the knowledge graph",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject()
                                .put("deletions", new JSONObject().put("type", "array").put("items", delObsItem)))
                        .put("required", new JSONArray().put("deletions"))));

        // 6. delete_relations
        tools.put(toolSchema("delete_relations", "Delete multiple relations from the knowledge graph",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject()
                                .put("relations", new JSONObject().put("type", "array").put("items", relationItem)))
                        .put("required", new JSONArray().put("relations"))));

        // 7. read_graph
        tools.put(toolSchema("read_graph", "Read the entire knowledge graph",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject())));

        // 8. search_nodes
        tools.put(toolSchema("search_nodes", "Search for nodes in the knowledge graph based on a query",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject()
                                .put("query", prop("string", "The search query to match against entity names, types, and observation content")))
                        .put("required", new JSONArray().put("query"))));

        // 9. open_nodes
        tools.put(toolSchema("open_nodes", "Open specific nodes in the knowledge graph by their names",
                new JSONObject()
                        .put("type", "object")
                        .put("properties", new JSONObject()
                                .put("names", new JSONObject()
                                        .put("type", "array")
                                        .put("items", new JSONObject().put("type", "string"))
                                        .put("description", "An array of entity names to retrieve")))
                        .put("required", new JSONArray().put("names"))));

        return tools;
    }

    public PhoneToolExecutor.ToolResult execute(String toolName, JSONObject args) {
        if (args == null) {
            args = new JSONObject();
        }
        synchronized (lock) {
            try {
                switch (toolName) {
                    case "create_entities":
                        return createEntities(args.optJSONArray("entities"));
                    case "create_relations":
                        return createRelations(args.optJSONArray("relations"));
                    case "add_observations":
                        return addObservations(args.optJSONArray("observations"));
                    case "delete_entities":
                        return deleteEntities(args.optJSONArray("entityNames"));
                    case "delete_observations":
                        return deleteObservations(args.optJSONArray("deletions"));
                    case "delete_relations":
                        return deleteRelations(args.optJSONArray("relations"));
                    case "read_graph":
                        return readGraph();
                    case "search_nodes":
                        return searchNodes(args.optString("query", ""));
                    case "open_nodes":
                        return openNodes(args.optJSONArray("names"));
                    default:
                        return new PhoneToolExecutor.ToolResult("Unknown memory tool: " + toolName, null, true);
                }
            } catch (Throwable t) {
                Log.w(TAG, "memory tool " + toolName + " failed", t);
                return new PhoneToolExecutor.ToolResult("Error in " + toolName + ": " + t.getMessage(), null, true);
            }
        }
    }

    private static final class Graph {
        final LinkedHashMap<String, Entity> entities = new LinkedHashMap<>();
        final LinkedHashMap<String, Relation> relations = new LinkedHashMap<>();
    }

    private Graph loadGraph() {
        Graph g = new Graph();
        if (!storageFile.isFile() || storageFile.length() == 0) {
            return g;
        }
        try (BufferedReader br = new BufferedReader(
                new InputStreamReader(new FileInputStream(storageFile), StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) continue;
                try {
                    JSONObject obj = new JSONObject(trimmed);
                    String type = obj.optString("type", "");
                    if ("entity".equals(type)) {
                        String name = obj.optString("name", "");
                        if (name.isEmpty()) continue;
                        Entity e = g.entities.get(name);
                        if (e == null) {
                            e = new Entity(name, obj.optString("entityType", ""));
                            g.entities.put(name, e);
                        }
                        JSONArray obs = obj.optJSONArray("observations");
                        if (obs != null) {
                            for (int i = 0; i < obs.length(); i++) {
                                String s = obs.optString(i, null);
                                if (s != null) e.observations.add(s);
                            }
                        }
                    } else if ("relation".equals(type)) {
                        String from = obj.optString("from", "");
                        String to = obj.optString("to", "");
                        String relType = obj.optString("relationType", "");
                        if (!from.isEmpty() && !to.isEmpty()) {
                            Relation r = new Relation(from, to, relType);
                            g.relations.put(r.key(), r);
                        }
                    }
                } catch (Throwable ignored) {
                }
            }
        } catch (Throwable t) {
            Log.w(TAG, "loadGraph failed: " + t.getMessage());
        }
        return g;
    }

    private void saveGraph(Graph g) throws Exception {
        File parent = storageFile.getParentFile();
        if (parent != null && !parent.isDirectory()) {
            parent.mkdirs();
        }
        StringBuilder sb = new StringBuilder();
        for (Entity e : g.entities.values()) {
            JSONObject obj = new JSONObject();
            obj.put("type", "entity");
            obj.put("name", e.name);
            obj.put("entityType", e.entityType);
            JSONArray obs = new JSONArray();
            for (String o : e.observations) {
                obs.put(o);
            }
            obj.put("observations", obs);
            sb.append(obj.toString()).append('\n');
        }
        for (Relation r : g.relations.values()) {
            JSONObject obj = new JSONObject();
            obj.put("type", "relation");
            obj.put("from", r.from);
            obj.put("to", r.to);
            obj.put("relationType", r.relationType);
            sb.append(obj.toString()).append('\n');
        }
        AtomicFileWriter.writeText(storageFile, sb.toString());
    }

    private PhoneToolExecutor.ToolResult createEntities(JSONArray entitiesArr) throws Exception {
        Graph g = loadGraph();
        JSONArray created = new JSONArray();
        if (entitiesArr != null) {
            for (int i = 0; i < entitiesArr.length(); i++) {
                JSONObject item = entitiesArr.optJSONObject(i);
                if (item == null) continue;
                String name = item.optString("name", "").trim();
                if (name.isEmpty() || g.entities.containsKey(name)) continue;
                Entity e = new Entity(name, item.optString("entityType", ""));
                JSONArray obs = item.optJSONArray("observations");
                if (obs != null) {
                    for (int j = 0; j < obs.length(); j++) {
                        String s = obs.optString(j, null);
                        if (s != null) e.observations.add(s);
                    }
                }
                g.entities.put(name, e);
                created.put(entityToJson(e));
            }
        }
        saveGraph(g);
        return new PhoneToolExecutor.ToolResult(created.toString(2), null, false);
    }

    private PhoneToolExecutor.ToolResult createRelations(JSONArray relsArr) throws Exception {
        Graph g = loadGraph();
        JSONArray created = new JSONArray();
        if (relsArr != null) {
            for (int i = 0; i < relsArr.length(); i++) {
                JSONObject item = relsArr.optJSONObject(i);
                if (item == null) continue;
                String from = item.optString("from", "").trim();
                String to = item.optString("to", "").trim();
                String relType = item.optString("relationType", "").trim();
                if (from.isEmpty() || to.isEmpty()) continue;
                Relation r = new Relation(from, to, relType);
                if (!g.relations.containsKey(r.key())) {
                    g.relations.put(r.key(), r);
                    created.put(relationToJson(r));
                }
            }
        }
        saveGraph(g);
        return new PhoneToolExecutor.ToolResult(created.toString(2), null, false);
    }

    private PhoneToolExecutor.ToolResult addObservations(JSONArray obsArr) throws Exception {
        Graph g = loadGraph();
        JSONArray results = new JSONArray();
        if (obsArr != null) {
            for (int i = 0; i < obsArr.length(); i++) {
                JSONObject item = obsArr.optJSONObject(i);
                if (item == null) continue;
                String name = item.optString("entityName", "");
                Entity e = g.entities.get(name);
                if (e == null) {
                    return new PhoneToolExecutor.ToolResult("Entity with name " + name + " not found", null, true);
                }
                JSONArray added = new JSONArray();
                JSONArray contents = item.optJSONArray("contents");
                if (contents != null) {
                    for (int j = 0; j < contents.length(); j++) {
                        String s = contents.optString(j, null);
                        if (s != null && e.observations.add(s)) {
                            added.put(s);
                        }
                    }
                }
                results.put(new JSONObject()
                        .put("entityName", name)
                        .put("addedObservations", added));
            }
        }
        saveGraph(g);
        return new PhoneToolExecutor.ToolResult(results.toString(2), null, false);
    }

    private PhoneToolExecutor.ToolResult deleteEntities(JSONArray namesArr) throws Exception {
        Graph g = loadGraph();
        Set<String> toDelete = new LinkedHashSet<>();
        if (namesArr != null) {
            for (int i = 0; i < namesArr.length(); i++) {
                String n = namesArr.optString(i, "");
                if (!n.isEmpty()) toDelete.add(n);
            }
        }
        for (String n : toDelete) {
            g.entities.remove(n);
        }
        Iterator<Map.Entry<String, Relation>> it = g.relations.entrySet().iterator();
        while (it.hasNext()) {
            Relation r = it.next().getValue();
            if (toDelete.contains(r.from) || toDelete.contains(r.to)) {
                it.remove();
            }
        }
        saveGraph(g);
        return new PhoneToolExecutor.ToolResult("Entities deleted successfully", null, false);
    }

    private PhoneToolExecutor.ToolResult deleteObservations(JSONArray delArr) throws Exception {
        Graph g = loadGraph();
        if (delArr != null) {
            for (int i = 0; i < delArr.length(); i++) {
                JSONObject item = delArr.optJSONObject(i);
                if (item == null) continue;
                Entity e = g.entities.get(item.optString("entityName", ""));
                if (e == null) continue;
                JSONArray obs = item.optJSONArray("observations");
                if (obs != null) {
                    for (int j = 0; j < obs.length(); j++) {
                        String s = obs.optString(j, null);
                        if (s != null) e.observations.remove(s);
                    }
                }
            }
        }
        saveGraph(g);
        return new PhoneToolExecutor.ToolResult("Observations deleted successfully", null, false);
    }

    private PhoneToolExecutor.ToolResult deleteRelations(JSONArray relsArr) throws Exception {
        Graph g = loadGraph();
        if (relsArr != null) {
            for (int i = 0; i < relsArr.length(); i++) {
                JSONObject item = relsArr.optJSONObject(i);
                if (item == null) continue;
                Relation r = new Relation(
                        item.optString("from", ""),
                        item.optString("to", ""),
                        item.optString("relationType", ""));
                g.relations.remove(r.key());
            }
        }
        saveGraph(g);
        return new PhoneToolExecutor.ToolResult("Relations deleted successfully", null, false);
    }

    private PhoneToolExecutor.ToolResult readGraph() throws Exception {
        Graph g = loadGraph();
        return new PhoneToolExecutor.ToolResult(graphToJson(g.entities.values(), g.relations.values()).toString(2), null, false);
    }

    private PhoneToolExecutor.ToolResult searchNodes(String query) throws Exception {
        Graph g = loadGraph();
        String q = query == null ? "" : query.toLowerCase(Locale.ROOT);
        List<Entity> matched = new ArrayList<>();
        Set<String> matchedNames = new LinkedHashSet<>();
        for (Entity e : g.entities.values()) {
            boolean hit = e.name.toLowerCase(Locale.ROOT).contains(q)
                    || e.entityType.toLowerCase(Locale.ROOT).contains(q);
            if (!hit) {
                for (String obs : e.observations) {
                    if (obs.toLowerCase(Locale.ROOT).contains(q)) {
                        hit = true;
                        break;
                    }
                }
            }
            if (hit) {
                matched.add(e);
                matchedNames.add(e.name);
            }
        }
        List<Relation> rels = new ArrayList<>();
        for (Relation r : g.relations.values()) {
            if (matchedNames.contains(r.from) && matchedNames.contains(r.to)) {
                rels.add(r);
            }
        }
        return new PhoneToolExecutor.ToolResult(graphToJson(matched, rels).toString(2), null, false);
    }

    private PhoneToolExecutor.ToolResult openNodes(JSONArray namesArr) throws Exception {
        Graph g = loadGraph();
        Set<String> wanted = new LinkedHashSet<>();
        if (namesArr != null) {
            for (int i = 0; i < namesArr.length(); i++) {
                String n = namesArr.optString(i, "");
                if (!n.isEmpty()) wanted.add(n);
            }
        }
        List<Entity> matched = new ArrayList<>();
        Set<String> matchedNames = new LinkedHashSet<>();
        for (String name : wanted) {
            Entity e = g.entities.get(name);
            if (e != null) {
                matched.add(e);
                matchedNames.add(e.name);
            }
        }
        List<Relation> rels = new ArrayList<>();
        for (Relation r : g.relations.values()) {
            if (matchedNames.contains(r.from) && matchedNames.contains(r.to)) {
                rels.add(r);
            }
        }
        return new PhoneToolExecutor.ToolResult(graphToJson(matched, rels).toString(2), null, false);
    }

    private static JSONObject graphToJson(Iterable<Entity> entities, Iterable<Relation> relations) throws Exception {
        JSONArray eArr = new JSONArray();
        for (Entity e : entities) {
            eArr.put(entityToJson(e));
        }
        JSONArray rArr = new JSONArray();
        for (Relation r : relations) {
            rArr.put(relationToJson(r));
        }
        return new JSONObject()
                .put("entities", eArr)
                .put("relations", rArr);
    }

    private static JSONObject entityToJson(Entity e) throws Exception {
        JSONArray obs = new JSONArray();
        for (String o : e.observations) {
            obs.put(o);
        }
        return new JSONObject()
                .put("name", e.name)
                .put("entityType", e.entityType)
                .put("observations", obs);
    }

    private static JSONObject relationToJson(Relation r) throws Exception {
        return new JSONObject()
                .put("from", r.from)
                .put("to", r.to)
                .put("relationType", r.relationType);
    }

    private static JSONObject prop(String type, String description) throws Exception {
        return new JSONObject().put("type", type).put("description", description);
    }

    private static JSONObject toolSchema(String name, String desc, JSONObject inputSchema) throws Exception {
        return new JSONObject()
                .put("name", name)
                .put("description", desc)
                .put("inputSchema", inputSchema);
    }
}
