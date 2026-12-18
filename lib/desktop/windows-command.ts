/**
 * Starting a program on Windows without a shell (MIN-1132).
 *
 * npm installs a CLI as a `.cmd` shim next to a `.ps1` one (`claude.cmd`,
 * `codex.cmd`, `opencode.cmd`), and Node refuses to start a `.cmd` or `.bat`
 * without a shell since CVE-2024-27980. A shim npm wrote is read instead: it
 * names the script it hands to Node (or the program it runs), so the app
 * starts that directly and each argument reaches it as it is. Any other batch
 * file goes through `cmd.exe /d /s /c` with its arguments escaped for
 * `cmd.exe`, and a lone `.ps1` through `powershell.exe -File`.
 *
 * Pure, so it can be tested on any system: the desktop shell passes the file
 * reads.
 */

/** The extensions PATH lookup tries when `PATHEXT` is not set, as Windows does. */
export const DEFAULT_PATHEXT = ".COM;.EXE;.BAT;.CMD";

/** The extensions the app knows how to start: the others in `PATHEXT` (`.VBS`, `.JS`) need a host. */
const STARTABLE = new Set([".com", ".exe", ".bat", ".cmd"]);

/** `PATHEXT`'s startable extensions, in its order, lower case. */
export function windowsPathExtensions(pathext: string | undefined): string[] {
  const listed = (pathext || DEFAULT_PATHEXT)
    .split(";")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => STARTABLE.has(entry));
  return listed.length > 0 ? [...new Set(listed)] : [".com", ".exe", ".bat", ".cmd"];
}

export interface WindowsLaunchSpec {
  command: string;
  args: string[];
  /** The arguments are already one `cmd.exe` command line: Node must not quote them again. */
  windowsVerbatimArguments?: true;
}

export interface WindowsLaunchFiles {
  /** The file's text, or null when it cannot be read. */
  readFile(file: string): string | null;
  isFile(file: string): boolean;
  /** `node.exe` on PATH, for a shim without its own copy beside it. */
  findNode(): string | null;
  /** `%ComSpec%`, else `cmd.exe`. */
  comspec?: string;
}

/** Characters `cmd.exe` reads itself on a command line, outside or inside quotes. */
const CMD_META = /([()\][%!^"`<>&|;, *?])/g;

/**
 * One argument quoted for a program's own parser (MSVCRT rules: backslashes
 * before a quote are doubled), then escaped for `cmd.exe`. A batch file reads
 * its arguments through `%*`, which `cmd.exe` parses again, so batch
 * arguments are escaped twice.
 */
export function cmdArgument(value: string, batch: boolean): string {
  let quoted = value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\*)$/, "$1$1");
  quoted = `"${quoted}"`.replace(CMD_META, "^$1");
  return batch ? quoted.replace(CMD_META, "^$1") : quoted;
}

/** The program's own path on a `cmd.exe` command line. */
export function cmdCommand(file: string): string {
  return file.replace(CMD_META, "^$1");
}

/** `%dp0%` and `%~dp0` in a shim: its own folder, with the trailing backslash. */
const DP0 = /%~?dp0%?\\?/gi;

/**
 * What an npm or pnpm `.cmd` shim runs: the script it gives Node, or the
 * program it starts itself. Read from the last line that passes `%*` on:
 * `"%_prog%"  "%dp0%\node_modules\@openai\codex\bin\codex.js" %*`.
 */
export function readCmdShim(text: string, folder: string): { target: string; node: boolean } | null {
  const line = text.split(/\r?\n/).reverse().find((entry) => entry.includes("%*"));
  if (!line) return null;
  const quoted = [...line.matchAll(/"([^"]*)"/g)].map((match) => match[1]);
  const target = quoted.filter((entry) => /%~?dp0/i.test(entry) && !/node\.exe$/i.test(entry)).at(-1);
  if (!target) return null;
  const base = folder.replace(/[\\/]+$/, "");
  const resolved = `${base}\\${target.replace(DP0, "").replace(/^[\\/]+/, "")}`.replace(/\//g, "\\");
  const node = /%_prog%|(?:^|[\s"])node(?:\.exe)?["\s]/i.test(line) || /\.[cm]?js$/i.test(resolved);
  return { target: resolved, node };
}

const folderOf = (file: string) => file.replace(/[\\/][^\\/]*$/, "");

/**
 * How to start `file` with `args` on Windows. A program starts directly; a
 * shim npm or pnpm wrote starts what it names; any other batch file goes
 * through `cmd.exe`.
 */
export function windowsLaunch(file: string, args: readonly string[], files: WindowsLaunchFiles): WindowsLaunchSpec {
  const extension = /\.[^.\\/]+$/.exec(file)?.[0].toLowerCase() ?? "";
  if (extension === ".ps1") {
    return { command: "powershell.exe", args: ["-NoLogo", "-NoProfile", "-NonInteractive", "-File", file, ...args] };
  }
  if (extension !== ".cmd" && extension !== ".bat") return { command: file, args: [...args] };

  const text = files.readFile(file);
  const shim = text ? readCmdShim(text, folderOf(file)) : null;
  if (shim && files.isFile(shim.target)) {
    if (!shim.node) return { command: shim.target, args: [...args] };
    const beside = `${folderOf(file)}\\node.exe`;
    const node = files.isFile(beside) ? beside : files.findNode();
    if (node) return { command: node, args: [shim.target, ...args] };
  }
  const line = [cmdCommand(file), ...args.map((arg) => cmdArgument(arg, true))].join(" ");
  return { command: files.comspec || "cmd.exe", args: ["/d", "/s", "/c", `"${line}"`], windowsVerbatimArguments: true };
}
