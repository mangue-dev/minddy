/**
 * Small edits to a Supabase CLI `config.toml`: read a value, set one, set the
 * project. No imports, so the desktop app's browser-side bundles can use it
 * too (`lib/desktop/local-instance.ts`), alongside the launcher's named
 * instances (`scripts/local-instance.mjs`, MIN-858).
 */

function sectionRange(lines, section) {
  const start = lines.findIndex((line) => line.trim() === `[${section}]`);
  if (start < 0) return null;
  let end = start + 1;
  while (end < lines.length && !/^\s*\[/.test(lines[end])) end += 1;
  return [start, end];
}

/** The raw value of `key` in `[section]`, or null. */
export function tomlValue(text, section, key) {
  const lines = text.split(/\r?\n/);
  const range = sectionRange(lines, section);
  if (!range) return null;
  for (let index = range[0] + 1; index < range[1]; index += 1) {
    const match = new RegExp(`^\\s*${key}\\s*=\\s*(.+?)\\s*(?:#.*)?$`).exec(lines[index]);
    if (match) return match[1];
  }
  return null;
}

/** Sets `key = value` in `[section]`, after its existing keys when it is new. */
export function withTomlValue(text, section, key, value) {
  const lines = text.split("\n");
  const range = sectionRange(lines, section);
  if (!range) {
    const trimmed = text.replace(/\n*$/, "");
    return `${trimmed}\n\n[${section}]\n${key} = ${value}\n`;
  }
  const pattern = new RegExp(`^(\\s*)${key}\\s*=`);
  for (let index = range[0] + 1; index < range[1]; index += 1) {
    if (pattern.test(lines[index])) {
      lines[index] = `${pattern.exec(lines[index])[1]}${key} = ${value}`;
      return lines.join("\n");
    }
  }
  let insert = range[1];
  while (insert > range[0] + 1 && lines[insert - 1].trim() === "") insert -= 1;
  lines.splice(insert, 0, `${key} = ${value}`);
  return lines.join("\n");
}

/** Sets the top-level `project_id`, which the release's configuration must declare. */
export function withProjectId(text, projectId) {
  if (!/^\s*project_id\s*=/m.test(text)) throw new Error("supabase/config.toml has no project_id.");
  return text.replace(/^(\s*)project_id\s*=.*$/m, `$1project_id = "${projectId}"`);
}
