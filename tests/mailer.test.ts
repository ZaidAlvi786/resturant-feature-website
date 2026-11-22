import { afterEach, describe, expect, it, vi } from "vitest";
import { mailConfigured, sendMail } from "@/lib/mailer";

const message = { to: "staff@example.com", subject: "Reset your password", text: "Link" };
const respond = (status: number, body = "{}") => {
  const fetch = vi.fn(async (url: string, init: RequestInit) => { void url; void init; return new Response(body, { status }); });
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("mail through Brevo", () => {
  const configure = () => { vi.stubEnv("BREVO_API_KEY", "test-key"); vi.stubEnv("MAIL_FROM", "accounts@example.com"); };

  it("sends the request Brevo expects", async () => {
    configure();
    const fetch = respond(201);
    await sendMail(message);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect((init.headers as Record<string, string>)["api-key"]).toBe("test-key");
    expect(JSON.parse(init.body as string)).toEqual({
      sender: { email: "accounts@example.com", name: "Staff accounts" },
      to: [{ email: "staff@example.com" }], subject: "Reset your password", textContent: "Link",
    });
  });

  it("reports why Brevo refused", async () => {
    configure();
    respond(401, '{"message":"Key not found"}');
    await expect(sendMail(message)).rejects.toThrow("401: {\"message\":\"Key not found\"}");
  });

  it("is not considered configured in production without a sender", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BREVO_API_KEY", "test-key");
    vi.stubEnv("MAIL_FROM", "");
    vi.stubEnv("MAIL_WEBHOOK_URL", "");
    expect(mailConfigured()).toBe(false);
    vi.stubEnv("MAIL_FROM", "accounts@example.com");
    expect(mailConfigured()).toBe(true);
  });
});
