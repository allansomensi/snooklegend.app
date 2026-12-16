import { describe, expect, it } from "vitest";
import { ADVISORY_URL, SECURITY_TXT_DAYS, securityTxt } from "./security-txt";
import { ISSUES_URL } from "./site";

const NOW = new Date("2026-12-16T10:30:00Z");
const fields = (text: string) => text.split("\n").filter((l) => l && !l.startsWith("#"));

describe("security.txt", () => {
  it("has the fields RFC 9116 requires, and expires in less than a year", () => {
    const text = securityTxt(ISSUES_URL, NOW);
    expect(text.endsWith("\n")).toBe(true);
    expect(fields(text)).toEqual([
      `Contact: ${ADVISORY_URL}`,
      "Expires: 2027-10-12T00:00:00Z",
      "Preferred-Languages: en, pt, es",
      "Canonical: https://snooklegend.app/.well-known/security.txt",
    ]);
    const expires = Date.parse(/^Expires: (.+)$/m.exec(text)?.[1] ?? "");
    expect(expires - NOW.getTime()).toBeLessThan(365 * 86_400_000);
    expect(expires - NOW.getTime()).toBeGreaterThan((SECURITY_TXT_DAYS - 1) * 86_400_000);
  });

  it("lists the legal contact first when it is an e-mail or web address, never the public issues", () => {
    expect(fields(securityTxt("security@example.com", NOW)).slice(0, 2)).toEqual([
      "Contact: mailto:security@example.com",
      `Contact: ${ADVISORY_URL}`,
    ]);
    expect(fields(securityTxt("https://example.com/contact", NOW))[0]).toBe("Contact: https://example.com/contact");
    expect(securityTxt("Ask in the lounge", NOW)).not.toContain("lounge");
    expect(securityTxt(ISSUES_URL, NOW)).not.toContain(ISSUES_URL);
  });
});
