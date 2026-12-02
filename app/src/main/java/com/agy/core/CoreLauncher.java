package com.agy.core;

import com.agy.runtime.RuntimeManager;

import java.io.File;
import java.io.IOException;

/** Installs (phase 1 + phase 2) then launches the patched core process. */
public final class CoreLauncher {

    private CoreLauncher() {
    }

    public static Process launch(RuntimeManager runtime, File filesDir) throws IOException {
        // Phase 1 only: extract + verify the core (fail-closed, throws on
        // corruption) and return. Never wait on the ~90 MB bionic env here.
        runtime.installCore();
        // Phase 2: env toolchain + bridges on a daemon thread, in parallel
        // with core startup. Best-effort; the core boots without it.
        runtime.installEnvInBackground();
        ProcessBuilder pb = new ProcessBuilder(runtime.coreCommand());
        pb.directory(filesDir);
        pb.redirectErrorStream(true);
        runtime.applyEnvironment(pb);
        return pb.start();
    }

    /**
     * Fast in-place respawn for intentional soft restarts: skips redundant
     * runtime/web/bridge checks since the core is already installed and verified
     * in the current session. Falls back to full {@link #launch} if needed.
     */
    public static Process launchFast(RuntimeManager runtime, File filesDir) throws IOException {
        try {
            ProcessBuilder pb = new ProcessBuilder(runtime.coreCommand());
            pb.directory(filesDir);
            pb.redirectErrorStream(true);
            runtime.applyEnvironment(pb);
            return pb.start();
        } catch (IllegalStateException missing) {
            return launch(runtime, filesDir);
        }
    }
}
