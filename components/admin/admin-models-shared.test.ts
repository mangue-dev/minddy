import { describe, expect, it } from "vitest";
import { ConfigSaveError, configSaveErrorMessage } from "./admin-models-shared";

/**
 * A refused decision model names the part of the test decision that failed
 * (MIN-1192): the key, the credits, another refusal, an unreadable answer, a
 * slow model or an unreachable OpenRouter each read differently.
 */
function refusal(check: ConstructorParameters<typeof ConfigSaveError>[2], code = "compatibility_check_failed") {
  return new ConfigSaveError("Model failed the decision compatibility check", code, check);
}

describe("configSaveErrorMessage", () => {
  it.each([
    [{ reason: "no_key" }, "decisionModelErrors.check_no_key"],
    [{ reason: "http", httpStatus: 401 }, "decisionModelErrors.check_key_refused"],
    [{ reason: "http", httpStatus: 403 }, "decisionModelErrors.check_key_refused"],
    [{ reason: "http", httpStatus: 402 }, "decisionModelErrors.check_limit_reached"],
    [{ reason: "http", httpStatus: 429 }, "decisionModelErrors.check_limit_reached"],
    [{ reason: "http", httpStatus: 400 }, "decisionModelErrors.check_refused"],
    [{ reason: "invalid_response" }, "decisionModelErrors.check_invalid_response"],
    [{ reason: "timeout" }, "decisionModelErrors.check_timeout"],
    [{ reason: "network" }, "decisionModelErrors.check_network"],
    [{}, "decisionModelErrors.compatibility_check_failed"],
  ])("reads %o as %s", (check, key) => {
    expect(configSaveErrorMessage(refusal(check)).key).toBe(key);
  });

  it("states the time budget of a slow model", () => {
    expect(configSaveErrorMessage(refusal({ reason: "timeout" })).values).toEqual({ seconds: 5 });
  });

  it("shows the provider's words under the message, else the status of a refusal", () => {
    expect(configSaveErrorMessage(refusal({ reason: "http", httpStatus: 400, detail: "state must be a conversation" })))
      .toMatchObject({ description: "state must be a conversation" });
    expect(configSaveErrorMessage(refusal({ reason: "http", httpStatus: 404 })))
      .toMatchObject({ description: "HTTP 404" });
    expect(configSaveErrorMessage(refusal({ reason: "invalid_response", detail: "question priority: missing or invalid choice answer" })))
      .toMatchObject({ description: "question priority: missing or invalid choice answer" });
  });

  it("keeps the other refusals and the server's text for unknown ones", () => {
    expect(configSaveErrorMessage(refusal({}, "provider_mismatch")).key).toBe("decisionModelErrors.provider_mismatch");
    expect(configSaveErrorMessage(new ConfigSaveError("Value too long", "too_long"))).toEqual({ key: null, fallback: "Value too long" });
    expect(configSaveErrorMessage(new Error("HTTP 500"))).toEqual({ key: null, fallback: "HTTP 500" });
  });
});
