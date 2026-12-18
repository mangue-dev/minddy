import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * The runner as a service of the account that runs it (MIN-1212), so that it
 * starts with the machine, under the account signed in to the CLIs:
 *
 * - Linux: a systemd user unit, with lingering on so it starts at boot
 *   without a login. An account may turn lingering on for itself; where the
 *   system wants an administrator, `loginctl` asks for one in a terminal;
 * - macOS: a LaunchAgent, which starts when the account logs in. A service
 *   started before any login would gain nothing: Claude Code keeps its
 *   sign-in in the login keychain, which opens with the session. A Mac starts
 *   the runner by itself with automatic login; with FileVault on, unlocking
 *   the disk at startup logs the account in;
 * - Windows: a scheduled task at startup, under this account without its
 *   password stored (the "S4U" logon type), so it runs before anyone signs
 *   in. Creating it takes administrator rights: an installer without them
 *   asks Windows once (its UAC prompt). Refused, the runner falls back to a
 *   task at logon, run hidden, and says how to start it with Windows.
 *
 * The service restarts the runner when it fails or exits asking for it (an
 * update), and leaves it stopped when it ends on purpose (`EXIT_STOP`).
 */

/** The runner ended on purpose (removed from minddy): the service leaves it stopped. */
export const EXIT_STOP = 0;
/** The runner asks to be started again (an update). */
export const EXIT_RESTART = 75;

export const SERVICE_NAME = "minddy-runner";
export const LAUNCHD_LABEL = "app.minddy.runner";

export interface ServiceTarget {
  /** The Node executable. */
  node: string;
  /** The runner's script. */
  script: string;
  /** The PATH the CLIs are found on: the one of the shell that installed the service. */
  pathEnv: string;
}

function systemdQuote(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

export function systemdUnit(target: ServiceTarget): string {
  return [
    "[Unit]",
    "Description=minddy runner: minddy's code agent on this machine",
    "After=network-online.target",
    "Wants=network-online.target",
    "",
    "[Service]",
    `ExecStart=${systemdQuote(target.node)} ${systemdQuote(target.script)} start`,
    "Restart=on-failure",
    "RestartSec=5",
    `Environment=${systemdQuote(`PATH=${target.pathEnv}`)}`,
    "",
    "[Install]",
    "WantedBy=default.target",
    "",
  ].join("\n");
}

function xml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function launchdPlist(target: ServiceTarget): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LAUNCHD_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${xml(target.node)}</string>
    <string>${xml(target.script)}</string>
    <string>start</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>${xml(target.pathEnv)}</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key>
  <dict><key>SuccessfulExit</key><false/></dict>
  <key>ThrottleInterval</key><integer>5</integer>
  <key>StandardOutPath</key><string>/dev/null</string>
  <key>StandardErrorPath</key><string>/dev/null</string>
</dict>
</plist>
`;
}

/** A VBScript that starts the runner with no window, for the scheduled task. */
export function windowsLauncher(target: ServiceTarget): string {
  const quoted = (value: string) => `""${value.replace(/"/g, "")}""`;
  return `' minddy runner: starts the runner without a window (scheduled task "${SERVICE_NAME}").\r\n`
    + `CreateObject("WScript.Shell").Run "${quoted(target.node)} ${quoted(target.script)} start", 0, False\r\n`;
}

function powershellQuote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

/** The Windows account the task runs as: `COMPUTER\name`, or the domain's for a domain account. */
export function windowsAccount(env: Readonly<Record<string, string | undefined>> = process.env): string {
  const name = env.USERNAME || os.userInfo().username;
  return `${env.USERDOMAIN || os.hostname()}\\${name}`;
}

/**
 * The PowerShell that registers the task at startup: Node runs the runner
 * itself, so that ending the task stops it; no time limit, and a few
 * restarts when it fails.
 */
export function windowsStartupTask(target: ServiceTarget, account: string): string {
  return [
    "$ErrorActionPreference = 'Stop'",
    `$action = New-ScheduledTaskAction -Execute ${powershellQuote(target.node)} -Argument ${powershellQuote(`"${target.script}" start`)}`,
    "$trigger = New-ScheduledTaskTrigger -AtStartup",
    `$principal = New-ScheduledTaskPrincipal -UserId ${powershellQuote(account)} -LogonType S4U -RunLevel Limited`,
    "$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable"
      + " -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)",
    `Register-ScheduledTask -TaskName ${powershellQuote(SERVICE_NAME)} -Action $action -Trigger $trigger`
      + " -Principal $principal -Settings $settings -Force | Out-Null",
  ].join("\r\n");
}

function encoded(script: string): string {
  return Buffer.from(script, "utf16le").toString("base64");
}

/**
 * Runs a PowerShell script; `elevated` asks Windows for administrator rights
 * first, which shows its UAC prompt, so only where someone can answer it.
 */
function powershell(script: string, elevated = false): boolean {
  const args = ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand"];
  if (!elevated) return run("powershell.exe", [...args, encoded(script)], true);
  const inner = args.map(powershellQuote).join(",");
  const outer = `$p = Start-Process powershell.exe -Verb RunAs -Wait -PassThru -WindowStyle Hidden`
    + ` -ArgumentList ${inner},${powershellQuote(encoded(script))}; exit $p.ExitCode`;
  return run("powershell.exe", [...args, encoded(outer)], true);
}

function paths(config: string) {
  const home = os.homedir();
  return {
    systemd: path.join(process.env.XDG_CONFIG_HOME || path.join(home, ".config"), "systemd", "user", `${SERVICE_NAME}.service`),
    launchd: path.join(home, "Library", "LaunchAgents", `${LAUNCHD_LABEL}.plist`),
    windows: path.join(config, `${SERVICE_NAME}.vbs`),
  };
}

/** What the installer says about when the runner starts on a Mac. */
export function macosStartNote({ fileVault, autoLoginUser, user }: {
  fileVault: boolean;
  autoLoginUser: string | null;
  user: string;
}): string {
  if (fileVault) {
    return "The runner starts when this account logs in. With FileVault on, the Mac asks for the disk password at startup,"
      + " then logs this account in and starts the runner.";
  }
  if (autoLoginUser === user) return "The runner starts with the Mac: it logs this account in by itself.";
  return "The runner starts when this account logs in. To start it with the Mac, turn on automatic login for this account"
    + " in System Settings, Users & Groups.";
}

function output(command: string, args: string[]): string | null {
  try {
    return execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function lingering(user: string): boolean {
  return output("loginctl", ["show-user", user, "--property=Linger", "--value"]) === "yes";
}

/** `interactive` lets the command ask its owner something (a password) in the terminal that runs the installer. */
function run(command: string, args: string[], allowFailure = false, interactive = false): boolean {
  try {
    execFileSync(command, args, { stdio: interactive && process.stdin.isTTY === true ? "inherit" : "ignore", windowsHide: true });
    return true;
  } catch (error) {
    if (allowFailure) return false;
    throw error;
  }
}

/** Installs and starts the service; answers the notes to show its owner. */
export function installService(target: ServiceTarget, config: string): string[] {
  const files = paths(config);
  const notes: string[] = [];
  if (process.platform === "linux") {
    mkdirSync(path.dirname(files.systemd), { recursive: true });
    writeFileSync(files.systemd, systemdUnit(target));
    run("systemctl", ["--user", "daemon-reload"]);
    run("systemctl", ["--user", "enable", "--now", `${SERVICE_NAME}.service`]);
    run("systemctl", ["--user", "restart", `${SERVICE_NAME}.service`]);
    // Lingering starts the user's services at boot, with no one logged in.
    const user = os.userInfo().username;
    if (!lingering(user)) run("loginctl", ["enable-linger", user], true, true);
    notes.push(lingering(user)
      ? "The runner starts when the computer starts, before anyone logs in."
      : `The runner starts when this account logs in. To start it with the computer, run: sudo loginctl enable-linger ${user}`);
  } else if (process.platform === "darwin") {
    mkdirSync(path.dirname(files.launchd), { recursive: true });
    writeFileSync(files.launchd, launchdPlist(target));
    const domain = `gui/${os.userInfo().uid}`;
    run("launchctl", ["bootout", `${domain}/${LAUNCHD_LABEL}`], true);
    // Without anyone logged in to the Mac's screen (an install over SSH), it starts at the next login.
    if (!run("launchctl", ["bootstrap", domain, files.launchd], true)) {
      notes.push("No one is logged in to this Mac's screen: the runner starts at the next login.");
    }
    notes.push(macosStartNote({
      fileVault: output("fdesetup", ["isactive"]) === "true",
      autoLoginUser: output("defaults", ["read", "/Library/Preferences/com.apple.loginwindow", "autoLoginUser"]),
      user: os.userInfo().username,
    }));
  } else if (process.platform === "win32") {
    mkdirSync(config, { recursive: true });
    // Kept for a restart after an update, which happens outside the task.
    writeFileSync(files.windows, windowsLauncher(target));
    // The runner the task runs now, if any, makes way for the new version.
    run("schtasks", ["/End", "/TN", SERVICE_NAME], true);
    const task = windowsStartupTask(target, windowsAccount());
    const atStartup = powershell(task) || (process.stdin.isTTY === true && powershell(task, true));
    if (atStartup) {
      // A task created with administrator rights may not start without them: the launcher does.
      if (!run("schtasks", ["/Run", "/TN", SERVICE_NAME], true)) restartOutsideService(config);
      notes.push("The runner starts with Windows, before anyone signs in.");
    } else {
      run("schtasks", ["/Create", "/TN", SERVICE_NAME, "/TR", `wscript.exe "${files.windows}"`, "/SC", "ONLOGON", "/RL", "LIMITED", "/F"]);
      run("schtasks", ["/Run", "/TN", SERVICE_NAME]);
      notes.push("The runner starts when this account signs in to Windows. To start it with Windows instead,"
        + " run \"minddy-runner service install\" in a PowerShell opened as administrator.");
    }
  } else {
    throw new Error(`No service for ${process.platform}: run "minddy-runner start" yourself.`);
  }
  return notes;
}

export function uninstallService(config: string): void {
  const files = paths(config);
  if (process.platform === "linux") {
    run("systemctl", ["--user", "disable", "--now", `${SERVICE_NAME}.service`], true);
    rmSync(files.systemd, { force: true });
    run("systemctl", ["--user", "daemon-reload"], true);
  } else if (process.platform === "darwin") {
    run("launchctl", ["bootout", `gui/${os.userInfo().uid}/${LAUNCHD_LABEL}`], true);
    rmSync(files.launchd, { force: true });
  } else if (process.platform === "win32") {
    run("schtasks", ["/End", "/TN", SERVICE_NAME], true);
    // A task at startup was created with administrator rights, and may take them to remove.
    if (!run("schtasks", ["/Delete", "/TN", SERVICE_NAME, "/F"], true) && process.stdin.isTTY === true) {
      powershell(`Stop-ScheduledTask -TaskName ${powershellQuote(SERVICE_NAME)} -ErrorAction SilentlyContinue;`
        + ` Unregister-ScheduledTask -TaskName ${powershellQuote(SERVICE_NAME)} -Confirm:$false`, true);
    }
    rmSync(files.windows, { force: true });
  }
}

export function serviceInstalled(config: string): boolean {
  const files = paths(config);
  if (process.platform === "linux") return existsSync(files.systemd);
  if (process.platform === "darwin") return existsSync(files.launchd);
  if (process.platform === "win32") return existsSync(files.windows);
  return false;
}

/**
 * Starts the runner again after an update where the service would not: a
 * scheduled task does not restart a task that ended.
 */
export function restartOutsideService(config: string): void {
  if (process.platform !== "win32" || !serviceInstalled(config)) return;
  spawn("wscript.exe", [paths(config).windows], { detached: true, stdio: "ignore", windowsHide: true }).unref();
}
