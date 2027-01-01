import { fixLoopbackUrl } from "../lib/routeChecks/statusCodeLoopback";

describe("fixLoopbackUrl", () => {
  it("downgrades HTTPS only for the exact localhost hostname", () => {
    expect(fixLoopbackUrl("https://localhost:3000/posts/123?format=html")).toBe(
      "http://localhost:3000/posts/123?format=html",
    );
  });

  it("does not rewrite a hostname that merely starts with localhost", () => {
    expect(fixLoopbackUrl("https://localhost.evil.example/posts/123")).toBe(
      "https://localhost.evil.example/posts/123",
    );
  });

  it("does not treat localhost userinfo as the URL hostname", () => {
    expect(fixLoopbackUrl("https://localhost@evil.example/posts/123")).toBe(
      "https://localhost@evil.example/posts/123",
    );
  });
});
