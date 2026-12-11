import { describe, expect, it } from "vitest";

import { AI_MODEL_CONFIG_FIELDS, legacyKeysOf } from "@/lib/ai-model-config";

/**
 * Freezes the whole settings registry: every key, kind, fallback model id,
 * group and label, with the retired rows each key still reads. A model id
 * changing here is a product decision, so it must show up in review.
 */
describe("AI_MODEL_CONFIG_FIELDS", () => {
  it("keeps its published output", async () => {
    const rows = AI_MODEL_CONFIG_FIELDS.map((field) => ({ ...field, legacy: legacyKeysOf(field.key) }));
    await expect(JSON.stringify(rows, null, 2) + "\n").toMatchFileSnapshot(
      "./__snapshots__/ai-model-config-fields.json",
    );
  });
});
