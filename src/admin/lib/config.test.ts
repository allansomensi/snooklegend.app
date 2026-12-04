import { afterEach, describe, expect, it, vi } from "vitest";
import { apiBase, apiOrigin } from "./config";

describe("the game server's address", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is the one set, without a slash at the end", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", " https://api.example.com/ ");
    expect(apiBase()).toBe("https://api.example.com");
    expect(apiOrigin()).toBe("https://api.example.com");
  });

  it("is a local server's while developing and testing", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    expect(apiBase()).toBe("http://localhost:7878");
  });

  it("is none in a production build made without it", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => apiBase()).toThrow("NEXT_PUBLIC_API_URL");
    expect(apiOrigin()).toBe("'none'");
  });
});
