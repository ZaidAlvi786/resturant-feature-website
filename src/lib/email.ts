import type { Settings } from "@/modules/types";

export type Brand = Pick<Settings, "name" | "tagline" | "address" | "phone" | "email" | "theme" | "logoUrl">;

export interface Letter {
  heading: string;
  intro: string;
  button: { label: string; url: string };
  /** Small print under the button: expiry, and what to do if it wasn't them. */
  note: string;
}

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** One branded layout for every message, as HTML with a plain-text twin. Tables and inline styles because mail apps
 *  ignore most stylesheets. */
export function letter(brand: Brand, { heading, intro, button, note }: Letter) {
  const t = brand.theme;
  const contact = [brand.address, brand.phone, brand.email].filter(Boolean);
  const text = `${heading}\n\n${intro}\n\n${button.label}:\n${button.url}\n\n${note}\n\n--\n${[brand.name, ...contact].join("\n")}`;
  const serif = "Georgia,'Times New Roman',serif";
  const sans = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  // A logo stored as a site path needs the full address; the link in this email already carries the right host.
  const logo = brand.logoUrl
    ? `<img src="${escape(new URL(brand.logoUrl, button.url).href)}" alt="${escape(brand.name)}" height="48" style="height:48px;border:0;">`
    : `<span style="font:bold 26px ${serif};color:${escape(t.ink)};">${escape(brand.name)}</span>`;
  const small = `font:13px/1.6 ${sans};color:${escape(t.muted)};`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(heading)}</title></head>
<body style="margin:0;padding:0;background:${escape(t.bg)};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${escape(t.bg)};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td align="center" style="padding-bottom:20px;">${logo}${brand.tagline ? `<div style="${small}margin-top:4px;">${escape(brand.tagline)}</div>` : ""}</td></tr>
<tr><td style="background:${escape(t.surface)};border:1px solid ${escape(t.line)};border-top:4px solid ${escape(t.accent)};border-radius:12px;padding:32px 28px;" align="center">
<h1 style="margin:0 0 12px;font:bold 24px/1.3 ${serif};color:${escape(t.ink)};">${escape(heading)}</h1>
<p style="margin:0 0 24px;font:15px/1.6 ${sans};color:${escape(t.ink)};">${escape(intro)}</p>
<a href="${escape(button.url)}" style="display:inline-block;background:${escape(t.accent)};color:${escape(t.accentInk)};font:bold 15px ${sans};text-decoration:none;padding:14px 28px;border-radius:8px;">${escape(button.label)}</a>
<p style="margin:24px 0 0;${small}">${escape(note)}</p>
<p style="margin:16px 0 0;${small}word-break:break-all;">Button not working? Copy this address into your browser:<br><a href="${escape(button.url)}" style="color:${escape(t.muted)};">${escape(button.url)}</a></p>
</td></tr>
<tr><td align="center" style="padding-top:20px;${small}"><b style="color:${escape(t.ink)};">${escape(brand.name)}</b><br>${contact.map(escape).join("<br>")}</td></tr>
</table></td></tr></table></body></html>`;
  return { text, html };
}
