/**
 * Reads back the values a message was built with: `render` is the catalog
 * message itself, so the template follows every rewording and translation of
 * it. Null when `text` was not built from it. A value may hold anything, line
 * breaks included; between two of them, the first ends at the earliest place
 * the template allows.
 */
export function templateValues<Name extends string>(
  names: readonly Name[],
  render: (values: Record<Name, string>) => string,
  text: string,
): Record<Name, string> | null {
  // Private-use characters: no catalog holds them, and ICU leaves them alone.
  const marks = new Map(names.map((name, index) => [String.fromCharCode(0xe000 + index), name]));
  const template = render(Object.fromEntries([...marks].map(([mark, name]) => [name, mark])) as Record<Name, string>);
  const order: Name[] = [];
  const pattern = template.trim().split(/([\ue000-\uf8ff])/).map((part) => {
    const name = marks.get(part);
    if (!name) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Named twice, it holds the same words both times.
    if (order.includes(name)) return `\\${order.indexOf(name) + 1}`;
    order.push(name);
    return "([\\s\\S]+?)";
  }).join("");
  const match = new RegExp(`^${pattern}$`).exec(text.trim());
  return match && Object.fromEntries(order.map((name, index) => [name, match[index + 1]])) as Record<Name, string>;
}
