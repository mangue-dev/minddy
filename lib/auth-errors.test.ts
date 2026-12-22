import { describe, expect, it } from "vitest";
import { authErrorKey, authErrorMessage } from "@/lib/auth-errors";

/** A GoTrue denial as it happens in a `catch`. */
const authError = (code: string | undefined, message: string) =>
  Object.assign(new Error(message), code ? { code } : {});

describe("authErrorKey", () => {
  it("translates by the code", () => {
    expect(
      authErrorKey(
        authError(
          "weak_password",
          "Password is known to be weak and easy to guess, please choose a different one."
        )
      )
    ).toBe("errorWeakPassword");
    expect(authErrorKey(authError("user_already_exists", "User already registered"))).toBe(
      "errorUserExists"
    );
    expect(authErrorKey(authError("over_email_send_rate_limit", "…"))).toBe(
      "errorRateLimited"
    );
  });

  it("falls back to the message when the code is missing", () => {
    // Older versions of GoTrue do not set `code`.
    expect(
      authErrorKey(new Error("Password is known to be weak and easy to guess"))
    ).toBe("errorWeakPassword");
    expect(authErrorKey(new Error("User already registered"))).toBe("errorUserExists");
    expect(authErrorKey(new Error("Invalid login credentials"))).toBe(
      "errorInvalidCredentials"
    );
  });

  it("prefers the code over the message", () => {
    expect(
      authErrorKey(authError("email_not_confirmed", "User already registered"))
    ).toBe("errorEmailNotConfirmed");
  });

  it("says a request cut off by the backend deadline as a network failure (MIN-1064)", () => {
    const aborted = Object.assign(new Error("Fetch is aborted"), { name: "AuthRetryableFetchError" });
    expect(authErrorKey(aborted)).toBe("errorNetwork");
    expect(authErrorKey(new TypeError("Failed to fetch"))).toBe("errorNetwork");
    expect(authErrorKey(new DOMException("Request timed out", "TimeoutError"))).toBe("errorNetwork");
  });

  // auth-js wraps every 5xx in an AuthRetryableFetchError, code dropped.
  const serverError = (status: number, message: string) =>
    Object.assign(new Error(message), { name: "AuthRetryableFetchError", status });

  it("does not call an answered 5xx a network failure (MIN-1224)", () => {
    expect(authErrorKey(serverError(500, "Database error finding user"))).toBe("errorUnexpected");
    expect(authErrorKey(serverError(503, "{}"))).toBe("errorUnexpected");
  });

  it("says when the email could not be sent", () => {
    expect(authErrorKey(serverError(500, "Error sending recovery email"))).toBe("errorEmailNotSent");
    expect(authErrorKey(serverError(500, "Error sending confirmation email"))).toBe("errorEmailNotSent");
    // The same failure, from a client that keeps the code.
    expect(authErrorKey(authError("unexpected_failure", "Error sending recovery email"))).toBe("errorEmailNotSent");
  });

  it("keeps the timeout message when no answer came", () => {
    expect(authErrorKey(serverError(0, "Failed to fetch"))).toBe("errorNetwork");
    expect(authErrorKey(serverError(504, "Gateway Timeout"))).toBe("errorNetwork");
    expect(authErrorKey(new DOMException("Aborted", "AbortError"))).toBe("errorNetwork");
  });

  it("returns null for what it does not know", () => {
    expect(authErrorKey(new Error("Unexpected token"))).toBeNull();
    expect(authErrorKey(authError("some_new_code", "Something new"))).toBeNull();
    expect(authErrorKey(null)).toBeNull();
    expect(authErrorKey("boom")).toBeNull();
  });
});

describe("authErrorMessage", () => {
  const translate = (key: string) => `translated:${key}`;

  it("translates what it knows", () => {
    expect(authErrorMessage(authError("weak_password", "…"), translate)).toBe(
      "translated:errorWeakPassword"
    );
  });

  it("never shows a message that says nothing — the « {} » seen in reality", () => {
    // supabase-js copies `msg` from the response body; without it, it stringifies
    // the body. An error response to the empty body therefore gave “{}” under the
    // sign-up form.
    expect(authErrorMessage(new Error("{}"), translate)).toBe("translated:errorUnexpected");
    expect(authErrorMessage(new Error("   "), translate)).toBe("translated:errorUnexpected");
    expect(authErrorMessage(new Error('{"":""}'), translate)).toBe("translated:errorUnexpected");
  });

  it("keeps the original message on an unknown refusal", () => {
    // An EXACT English sentence is better than an invented French sentence:
    // the hole remains visible, therefore fillable.
    expect(authErrorMessage(new Error("Database error saving new user"), translate)).toBe(
      "Database error saving new user"
    );
  });

  it("always says something, even without a usable error", () => {
    expect(authErrorMessage({}, translate)).toBe("translated:errorUnexpected");
    expect(authErrorMessage(undefined, translate)).toBe("translated:errorUnexpected");
  });
});
