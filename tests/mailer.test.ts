import { afterEach, describe, expect, it, vi } from "vitest";
import { mailConfigured, sendMail } from "@/lib/mailer";

const message = { to: "staff@example.com", subject: "Reset your password", text: "Link" };
