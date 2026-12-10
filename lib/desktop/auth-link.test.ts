import { describe, expect, it } from "vitest";
import {
  buildDesktopAuthUrl,
  desktopAuthLinkFromCallback,
  desktopAuthLinkMatchesServer,
  parseDesktopAuthLink,
  type DesktopAuthLink,
} from "./auth-link";

/** The complete round trip: what the server sends, what the app reads back. */
function roundTrip(link: DesktopAuthLink): DesktopAuthLink | null {
  return parseDesktopAuthLink(buildDesktopAuthUrl(link));
}

describe("desktopAuthLinkFromCallback", () => {
  it("transmet le code OAuth sans l'échanger", () => {
    const link = desktopAuthLinkFromCallback(new URLSearchParams("code=abc123"));
    expect(link).toEqual({ kind: "code", code: "abc123", next: "/home" });
  });

  it("porte la destination d'après connexion", () => {
    const link = desktopAuthLinkFromCallback(
      new URLSearchParams("code=abc&next=%2Finbox")
    );
    expect(link).toEqual({ kind: "code", code: "abc", next: "/inbox" });
  });

  it("ramène une destination échappatoire à /home", () => {
    const link = desktopAuthLinkFromCallback(
      new URLSearchParams("code=abc&next=https%3A%2F%2Fevil.test")
    );
    expect(link).toEqual({ kind: "code", code: "abc", next: "/home" });
  });

  it("transmet le token d'un lien mail INTACT, avec son type", () => {
    const link = desktopAuthLinkFromCallback(
      new URLSearchParams("token_hash=tok&type=magiclink")
    );
    expect(link).toEqual({
      kind: "otp",
      tokenHash: "tok",
      type: "magiclink",
      next: "/home",
    });
  });

  it("refuse un type d'OTP inconnu", () => {
    const link = desktopAuthLinkFromCallback(
      new URLSearchParams("token_hash=tok&type=inventé")
    );
    expect(link).toEqual({
      kind: "error",
      error: "auth_callback_failed",
      reason: "missing_params",
    });
  });

  it("distingue le refus de consentement de la panne", () => {
    expect(
      desktopAuthLinkFromCallback(new URLSearchParams("error=access_denied"))
    ).toEqual({ kind: "error", error: "oauth_denied", reason: "access_denied" });
    expect(
      desktopAuthLinkFromCallback(new URLSearchParams("error=server_error"))
    ).toEqual({ kind: "error", error: "oauth_failed", reason: "server_error" });
  });

  it("l'erreur du provider passe AVANT tout le reste", () => {
    const link = desktopAuthLinkFromCallback(
      new URLSearchParams("error=access_denied&code=abc")
    );
    expect(link.kind).toBe("error");
  });

  it("ne laisse pas l'app attendre quand la query ne porte rien", () => {
    expect(desktopAuthLinkFromCallback(new URLSearchParams())).toEqual({
      kind: "error",
      error: "auth_callback_failed",
      reason: "missing_params",
    });
  });
});

describe("aller-retour serveur → app", () => {
  it("conserve un code et sa destination", () => {
    const link: DesktopAuthLink = { kind: "code", code: "a b+c", next: "/inbox" };
    expect(roundTrip(link)).toEqual(link);
  });

  it("conserve un OTP", () => {
    const link: DesktopAuthLink = {
      kind: "otp",
      tokenHash: "tok",
      type: "signup",
      next: "/home",
    };
    expect(roundTrip(link)).toEqual(link);
  });

  it("conserve une erreur", () => {
    const link: DesktopAuthLink = {
      kind: "error",
      error: "oauth_denied",
      reason: "access_denied",
    };
    expect(roundTrip(link)).toEqual(link);
  });

  it("émet bien notre schéma", () => {
    expect(
      buildDesktopAuthUrl({ kind: "code", code: "abc", next: "/home" })
    ).toBe("minddy://auth?code=abc");
  });
});

/**
 * MIN-345 — the nonce of the round. It only has value if it passes through INTACT the
 * three URL writes that separate the app request from the link it receives.
 */
describe("nonce du tour", () => {
  it("rapporte le nonce posé dans le redirectTo", () => {
    const link = desktopAuthLinkFromCallback(
      new URLSearchParams("code=abc&turn=n0nce")
    );
    expect(link).toEqual({ kind: "code", code: "abc", next: "/home", turn: "n0nce" });
  });

  it("survit à l'aller-retour serveur → app", () => {
    const link: DesktopAuthLink = {
      kind: "code",
      code: "abc",
      next: "/home",
      turn: "n0nce",
    };
    expect(roundTrip(link)).toEqual(link);
  });

  it("laisse un lien du système sans nonce — c'est ce qui le trahit", () => {
    expect(parseDesktopAuthLink("minddy://auth?code=abc")).toEqual({
      kind: "code",
      code: "abc",
      next: "/home",
      turn: undefined,
    });
  });
});

describe("parseDesktopAuthLink", () => {
  it("accepte la forme sans double barre oblique", () => {
    expect(parseDesktopAuthLink("minddy:auth?code=abc")).toEqual({
      kind: "code",
      code: "abc",
      next: "/home",
    });
  });

  it("refuse un autre schéma", () => {
    expect(parseDesktopAuthLink("https://www.minddy.app/auth?code=abc")).toBeNull();
  });

  it("refuse un autre hôte de notre schéma", () => {
    expect(parseDesktopAuthLink("minddy://run?code=abc")).toBeNull();
  });

  it("refuse un lien vide et une URL illisible", () => {
    expect(parseDesktopAuthLink("minddy://auth")).toBeNull();
    expect(parseDesktopAuthLink("")).toBeNull();
  });
});

describe("buildDesktopAuthUrl names its server (MIN-1106)", () => {
  it("adds the issuing origin, which the link reader ignores", () => {
    const url = buildDesktopAuthUrl(
      { kind: "code", code: "c", next: "/home", turn: "t" },
      "https://www.minddy.app",
    );
    expect(new URL(url).searchParams.get("origin")).toBe("https://www.minddy.app");
    expect(parseDesktopAuthLink(url)).toEqual({ kind: "code", code: "c", next: "/home", turn: "t" });
  });
});

describe("desktopAuthLinkMatchesServer (MIN-1106)", () => {
  const cloud = "https://www.minddy.app";
  it("delivers a link issued by the selected server", () => {
    expect(desktopAuthLinkMatchesServer(`minddy://auth?code=c&origin=${encodeURIComponent(cloud)}`, cloud)).toBe(true);
  });

  it("drops a link issued by another server than the selected one", () => {
    expect(desktopAuthLinkMatchesServer(
      `minddy://auth?code=c&origin=${encodeURIComponent(cloud)}`, "https://minddy.example.com",
    )).toBe(false);
  });

  it("accepts a link from a server too old to name itself", () => {
    expect(desktopAuthLinkMatchesServer("minddy://auth?code=c", "https://minddy.example.com")).toBe(true);
  });
});
