import { describe, expect, it } from "vitest";

import { isPrivateHttpOrigin, normalizeDesktopServerOrigin, selfHostedServerOrigin } from "./server-origin";

describe("normalizeDesktopServerOrigin", () => {
  it("accepts HTTPS servers and removes a trailing slash", () => {
    expect(normalizeDesktopServerOrigin(" https://tickets.example.com/ ")).toBe(
      "https://tickets.example.com",
    );
  });

  it("allows HTTP only for loopback servers", () => {
    expect(normalizeDesktopServerOrigin("http://localhost:6463")).toBe(
      "http://localhost:6463",
    );
    expect(normalizeDesktopServerOrigin("http://127.0.0.1:6463")).toBe(
      "http://127.0.0.1:6463",
    );
    for (const address of [
      "http://192.168.1.20",
      "http://10.0.0.8",
      "http://[fd12::8]",
      "http://203.0.113.20",
    ]) {
      expect(() => normalizeDesktopServerOrigin(address)).toThrow(/must use HTTPS/);
    }
  });

  it("allows HTTP on a private IPv4 address only when the desktop app asks for it", () => {
    for (const address of ["http://192.168.1.20", "http://10.0.0.8:3000", "http://172.20.4.1", "http://169.254.10.2"]) {
      expect(normalizeDesktopServerOrigin(address, { allowPrivateHttp: true })).toBe(new URL(address).origin);
      expect(isPrivateHttpOrigin(new URL(address).origin)).toBe(true);
    }
    for (const address of ["http://203.0.113.20", "http://172.32.0.1", "http://[fd12::8]", "http://minddy.lan"]) {
      expect(() => normalizeDesktopServerOrigin(address, { allowPrivateHttp: true })).toThrow(/must use HTTPS/);
    }
    expect(isPrivateHttpOrigin("https://192.168.1.20")).toBe(false);
    expect(isPrivateHttpOrigin("http://localhost:6463")).toBe(false);
  });

  it("rejects ambiguous or privileged addresses", () => {
    for (const address of [
      "tickets.example.com",
      "ftp://tickets.example.com",
      "https://user:secret@tickets.example.com",
      "https://tickets.example.com/signup",
      "https://tickets.example.com?next=/home",
    ]) {
      expect(() => normalizeDesktopServerOrigin(address)).toThrow();
    }
  });
});

describe("selfHostedServerOrigin", () => {
  const cloud = "https://www.minddy.app";
  const chosen = (address: string) => selfHostedServerOrigin(normalizeDesktopServerOrigin(address), cloud);

  it("reads minddy Cloud's address as Cloud, with or without www", () => {
    for (const address of [cloud, "https://minddy.app", "https://minddy.app/", " https://MINDDY.app:443 "]) {
      expect(chosen(address)).toBeNull();
    }
  });

  it("keeps every other server", () => {
    for (const address of [
      "https://preview.minddy.app",
      "https://minddy.app:8443",
      "https://minddy.app.example.com",
      "https://www.example.com",
      "http://localhost:6463",
    ]) {
      expect(chosen(address)).toBe(address);
    }
  });
});
