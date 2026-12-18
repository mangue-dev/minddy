import { createHash } from "node:crypto";
import { rmSync } from "node:fs";
import net from "node:net";
import path from "node:path";

/**
 * One runner per account on a machine (MIN-1212). The runner that starts
 * holds a local address no other process can listen on: a named pipe on
 * Windows, which disappears with its process, or a socket file elsewhere,
 * reclaimed when nothing answers on it any more. A second runner, started
 * by the service at boot while one runs, or by hand, waits a little for the
 * first to end (an update hands over this way), then gives up.
 */

export function runnerLockAddress(config: string, platform: NodeJS.Platform = process.platform): string {
  if (platform !== "win32") return path.posix.join(config, "runner.sock");
  const account = createHash("sha256").update(config.toLowerCase()).digest("hex").slice(0, 16);
  return `\\\\.\\pipe\\minddy-runner-${account}`;
}

function listen(address: string): Promise<net.Server | null> {
  return new Promise((resolve, reject) => {
    // Nothing is ever read: a connection is only another runner checking.
    const server = net.createServer((socket) => socket.destroy());
    server.once("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") resolve(null);
      else reject(error);
    });
    server.listen(address, () => resolve(server));
  });
}

function answers(address: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect(address);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

/**
 * Holds the lock, waiting up to `waitMs` for a runner that holds it to end.
 * Null when one still runs.
 */
export async function holdRunnerLock(address: string, { waitMs = 15_000, retryMs = 500 } = {}): Promise<net.Server | null> {
  const deadline = Date.now() + waitMs;
  let reclaimed = false;
  for (;;) {
    const server = await listen(address);
    if (server) {
      // The lock never keeps the process alive by itself.
      server.unref();
      return server;
    }
    // A socket file left by a runner that crashed: nothing answers on it.
    if (!reclaimed && !address.startsWith("\\\\.\\pipe\\") && !(await answers(address))) {
      reclaimed = true;
      rmSync(address, { force: true });
      continue;
    }
    if (Date.now() >= deadline) return null;
    await new Promise((resolve) => setTimeout(resolve, retryMs));
  }
}
