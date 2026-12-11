import { describe, expect, it } from "vitest";
import { isLoopbackOrigin, resolveLocalOwnerAdmin } from "./local-owner-admin";

describe("resolveLocalOwnerAdmin", () => {
  const local = { MINDDY_EDITION: "self-hosted", MINDDY_PUBLIC_APP_URL: "http://localhost:6463" };

  it("applies only with the marker, the self-hosted edition and a loopback address", () => {
    expect(resolveLocalOwnerAdmin({ ...local, MINDDY_LOCAL_OWNER_ADMIN: "1" })).toBe("active");
    // An unset edition is self-hosted.
    expect(resolveLocalOwnerAdmin({ MINDDY_PUBLIC_APP_URL: "http://127.0.0.1:6463", MINDDY_LOCAL_OWNER_ADMIN: "1" })).toBe("active");
  });

  it("is off without the marker or with 0", () => {
    expect(resolveLocalOwnerAdmin(local)).toBe("off");
    expect(resolveLocalOwnerAdmin({ ...local, MINDDY_LOCAL_OWNER_ADMIN: "0" })).toBe("off");
  });

  it("refuses the marker on a server, on Cloud, or with another value", () => {
    expect(resolveLocalOwnerAdmin({ ...local, MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_PUBLIC_APP_URL: "https://minddy.example.com" })).toBe("refused");
    expect(resolveLocalOwnerAdmin({ ...local, MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_PUBLIC_APP_URL: "http://192.168.1.20:6463" })).toBe("refused");
    expect(resolveLocalOwnerAdmin({ ...local, MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "cloud" })).toBe("refused");
    expect(resolveLocalOwnerAdmin({ ...local, MINDDY_LOCAL_OWNER_ADMIN: "1", MINDDY_EDITION: "bogus" })).toBe("refused");
    expect(resolveLocalOwnerAdmin({ ...local, MINDDY_LOCAL_OWNER_ADMIN: "true" })).toBe("refused");
    expect(resolveLocalOwnerAdmin({ MINDDY_LOCAL_OWNER_ADMIN: "1" })).toBe("refused");
  });
});

describe("isLoopbackOrigin", () => {
  it("accepts localhost, 127.0.0.0/8 and ::1 only", () => {
    for (const origin of ["http://localhost:6463", "https://localhost", "http://127.0.0.1:3000", "http://127.8.9.10", "http://[::1]:6463"]) {
      expect(isLoopbackOrigin(origin), origin).toBe(true);
    }
    for (const origin of ["http://localhost.example.com", "http://minddy.localhost", "http://0.0.0.0:6463", "http://10.0.0.2", "ftp://localhost", "not a url", undefined]) {
      expect(isLoopbackOrigin(origin), String(origin)).toBe(false);
    }
  });
});
