import { describe, expect, it } from "vitest";
import { letter, type Brand } from "@/lib/email";

const brand: Brand = {
  name: "Tom & <Jerry>", tagline: "", address: "1 Road", phone: "", email: "", logoUrl: "/logo.png",
  theme: { bg: "#000", surface: "#111", ink: "#fff", muted: "#aaa", line: "#333", accent: "#e00", accentInk: "#fff", display: "fraunces", radius: "8px" },
};

describe("email template", () => {
  const out = letter(brand, { heading: "Hello", intro: 'Hi <script>alert("x")</script>', note: "Expires soon.", button: { label: "Go", url: "https://shop.test/a#token=abc" } });
  it("escapes names and typed text", () => {
    expect(out.html).not.toContain("<script>");
    expect(out.html).toContain("Tom &#38; &#60;Jerry&#62;");
  });
  it("links the button, completes a relative logo and keeps a plain-text copy", () => {
    expect(out.html).toContain('href="https://shop.test/a#token=abc"');
    expect(out.html).toContain('src="https://shop.test/logo.png"');
    expect(out.text).toContain("https://shop.test/a#token=abc");
  });
});
