import { SITE_NAME } from "@/lib/site";
import { Art } from "./art";
import { Text } from "./text";

/** The mark and the name, the same size on both templates. */
export function Logo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <Art name="logo" width={68} />
      <Text size={44} weight="semibold">{SITE_NAME}</Text>
    </div>
  );
}
