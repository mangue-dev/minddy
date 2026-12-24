import type { DesktopIpcHandlers } from "@/lib/desktop/ipc-main";
import type { LocalAccountSession } from "@/lib/desktop/local-account";

interface LocalDependencies {
  /** The local clone this app runs, `null` when none is selected. */
  runtimeRoot: () => string | null;
  /** Whether the launcher this app started for `root` is still alive. */
  ownsRuntime: (root: string) => boolean;
  accountSession: (root: string) => Promise<LocalAccountSession | null>;
  setAccountPassword: (root: string, password: string) => Promise<boolean>;
  /** Resolves once the server has stopped, so the start that follows never races it. */
  stopRuntime: () => Promise<void> | void;
  startRuntime: (root: string) => Promise<void>;
  reloadWindow: () => void;
  /** Shows the instance's logs folder. */
  openLog: () => void;
  /** Whether the app installed the instance itself, rather than being given its folder. */
  managed: () => boolean;
  /** Shows the app's own removal screen. */
  showRemoval: () => void;
}

type LocalChannel =
  | "minddy:local-account:session"
  | "minddy:local-account:set-password"
  | "minddy:local-runtime:restart"
  | "minddy:local-runtime:managed"
  | "minddy:local-runtime:remove"
  | "minddy:local-runtime:open-log";

/**
 * The local instance this app installed: its channels' `local` policy admits
 * only that instance's pages while it is the selected server.
 */
export function localHandlers<E>(deps: LocalDependencies): Pick<DesktopIpcHandlers<E>, LocalChannel> {
  /** Whatever else answers on the local port is not the instance this app started. */
  const ownedRoot = () => {
    const root = deps.runtimeRoot();
    return root && deps.ownsRuntime(root) ? root : null;
  };
  return {
    // The local instance's managed account (MIN-781): the password never
    // leaves this process.
    "minddy:local-account:session": () => {
      const root = ownedRoot();
      return root ? deps.accountSession(root) : null;
    },
    // The owner chooses a password (MIN-857), which the app then signs in
    // with; the keychain copy follows.
    "minddy:local-account:set-password": async (_event, password) => {
      const root = ownedRoot();
      return root && password ? deps.setAccountPassword(root, password) : false;
    },
    // Applies an instance variable changed in the admin dashboard that needs
    // a restart (MIN-847).
    "minddy:local-runtime:restart": async () => {
      const root = ownedRoot();
      if (!root) return false;
      await deps.stopRuntime();
      await deps.startRuntime(root);
      deps.reloadWindow();
      return true;
    },
    "minddy:local-runtime:managed": () => deps.managed(),
    "minddy:local-runtime:remove": () => {
      if (deps.managed()) deps.showRemoval();
    },
    // The local sign-in page's way to the failure's details (MIN-1163).
    "minddy:local-runtime:open-log": () => {
      if (deps.runtimeRoot()) deps.openLog();
    },
  };
}
