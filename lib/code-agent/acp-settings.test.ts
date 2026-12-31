import { describe, expect, it } from "vitest";

import { ACP_PROFILES, acpModeChanges, acpModeNow, acpPermissionModes } from "./acp-profiles";
import { AcpSettings } from "./acp-settings";

const select = (id: string, currentValue: string, values: string[], category = id) => ({
  id, category, type: "select", currentValue, options: values.map((value) => ({ value, name: value.toUpperCase() })),
});

function settings(result: Record<string, unknown>): AcpSettings {
  const opened = new AcpSettings();
  opened.opened(result);
  return opened;
}

describe("the settings of an ACP agent (MIN-1281)", () => {
  it("reads both forms of the protocol, the newer one first", () => {
    const older = { models: { currentModelId: "a", availableModels: [{ modelId: "a", name: "A" }] },
      modes: { currentModeId: "plan", availableModes: [{ id: "plan", name: "Plan" }] } };
    expect(settings(older).of("model")).toMatchObject({ method: "session/set_model", current: "a" });
    expect(settings(older).of("mode")).toMatchObject({ method: "session/set_mode", current: "plan" });
    const both = settings({ ...older, configOptions: [select("model", "b", ["b", "c"])] });
    expect(both.of("model")).toMatchObject({ method: "session/set_config_option", current: "b" });
    // A change answers with the newer form alone: the older setting it does not name stays.
    both.replaced([select("model", "c", ["b", "c"])]);
    expect(both.defaultModel).toBe("c");
    expect(both.of("mode")?.current).toBe("plan");
    both.modeChanged("build");
    expect(both.of("mode")?.current).toBe("build");
  });

  it("gives each model the levels known for it, and files models under their provider", () => {
    const read = settings({
      models: { availableModels: ["pro", "pro-low", "pro-high", "lite-minimal", "lite-preview"].map((modelId) => ({ modelId })) },
      configOptions: [
        { ...select("model", "pro", []), options: [{ group: "google", name: "Google", options: [{ value: "pro", name: "Pro" }, { value: "lite", name: "Lite" }] }] },
        select("effort", "high", ["low", "high"], "thought_level"),
      ],
    });
    const provider = { id: "google", label: "Google" };
    expect(read.models()).toEqual([
      { id: "pro", label: "Pro", efforts: ["low", "high"], defaultEffort: "high", provider },
      { id: "lite", label: "Lite", efforts: ["minimal"], provider },
    ]);
  });
});

describe("the permission modes of each agent (MIN-1281)", () => {
  const copilot = (mode: string, allow: string, values = ["off", "auto", "on"]) =>
    settings({ configOptions: [select("mode", mode, ["https://agent#agent", "https://agent#plan"]), select("allow_all", allow, values)] });

  it("offers only the modes this version of the agent has", () => {
    expect(acpPermissionModes(ACP_PROFILES.copilot, copilot("https://agent#agent", "off")).map(({ kind }) => kind)).toEqual(["ask", "auto", "full_access"]);
    expect(acpPermissionModes(ACP_PROFILES.copilot, copilot("https://agent#agent", "off", ["off", "on"])).map(({ kind }) => kind)).toEqual(["ask", "full_access"]);
    // Antigravity edits files by itself in its most careful mode: minddy promises no mode that asks first.
    expect(acpPermissionModes(ACP_PROFILES.antigravity, settings({ configOptions: [select("mode", "default", ["default", "accept-edits"])] }))
      .map(({ kind }) => kind)).toEqual(["auto", "full_access"]);
  });

  it("changes only what differs, and reads back the mode the agent is in", () => {
    const [ask, auto] = ACP_PROFILES.copilot.modes;
    const now = copilot("https://agent#plan", "off");
    expect(acpModeChanges(ask!, now)).toEqual([{ setting: "mode", value: "https://agent#agent" }]);
    expect(acpModeChanges(auto!, copilot("https://agent#agent", "auto"))).toEqual([]);
    expect(acpModeNow(ACP_PROFILES.copilot, now)).toBeNull();
    expect(acpModeNow(ACP_PROFILES.copilot, copilot("https://agent#agent", "off"))).toBe("ask");
    expect(acpModeNow(ACP_PROFILES.copilot, copilot("https://agent#agent", "on"))).toBe("full-access");
  });
});
