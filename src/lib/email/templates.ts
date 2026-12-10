import "server-only";
import { splitEmoji } from "@/lib/invite-config";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const INK = "#141014";
const FONT = "font-family:Arial,Helvetica,sans-serif;";

function shell(inner: string, to: string) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;padding:0;background:#FFE3EE;${FONT}color:${INK}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFE3EE"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:3px solid ${INK};border-radius:24px">
<tr><td style="background:#FF3D8B;border-bottom:3px solid ${INK};border-radius:21px 21px 0 0;padding:16px 24px;font-size:20px;font-weight:900">shoot ur shot 💘</td></tr>
<tr><td style="padding:28px 24px 8px">${inner}</td></tr>
<tr><td style="padding:16px 24px 24px;font-size:12px;color:#6b5561;line-height:1.5">you're getting this because you sent an invite on shoot ur shot. ${esc(to)} never sees your email.</td></tr>
</table></td></tr></table></body></html>`;
}

const button = (href: string, label: string, bg = "#C8F53A") =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px 0 8px"><tr><td style="background:${bg};border:3px solid ${INK};border-radius:999px">
<a href="${esc(href)}" style="display:inline-block;padding:14px 26px;${FONT}font-size:17px;font-weight:900;color:${INK};text-decoration:none">${label}</a></td></tr></table>`;

const row = (k: string, v: string) =>
  `<tr><td style="padding:8px 0;border-bottom:1px solid #f1d5e1;font-size:13px;font-weight:700;color:#6b5561;width:70px">${k}</td><td style="padding:8px 0;border-bottom:1px solid #f1d5e1;font-size:16px;font-weight:700">${v}</td></tr>`;

export function yesEmail(o: {
  to: string;
  activity: string;
  day: string;
  time: string;
  dodged: number;
  link: string;
}) {
  const what = o.activity ? splitEmoji(o.activity, "💘") : null;
  const whatText = what ? `${what.emoji} ${what.label}` : "you pick 🤷";
  const subject = `${o.to} said YES 💖`;
  const dodgedLine =
    o.dodged > 0
      ? `<p style="margin:16px 0 0;font-size:15px">they dodged the no button ${o.dodged} ${o.dodged === 1 ? "time" : "times"}. it never stood a chance 🏃</p>`
      : "";
  const html = shell(
    `<p style="margin:0;display:inline-block;background:#C8F53A;border:2px solid ${INK};border-radius:999px;padding:4px 12px;font-size:13px;font-weight:700">it's official ✨</p>
<h1 style="margin:14px 0 6px;font-size:34px;line-height:1.05">${esc(o.to)} said YES 💖</h1>
<p style="margin:0 0 14px;font-size:16px">ok breathe. here's the plan.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${row("what", esc(whatText))}${row("when", esc(o.day || "you pick 🤷"))}${row("time", esc(o.time || "you pick 🤷"))}</table>
${dodgedLine}
${button(o.link, "make the story card 📸")}`,
    o.to,
  );
  const text = `${o.to} said YES 💖\n\nok breathe. here's the plan.\nwhat: ${whatText}\nwhen: ${o.day || "you pick"}\ntime: ${o.time || "you pick"}\n${o.dodged ? `\nthey dodged the no button ${o.dodged}x.\n` : ""}\nsee it + make the story card: ${o.link}`;
  return { subject, html, text };
}

/* calm: no jokes, no confetti */
export function noEmail(o: { to: string; reasonChip: string; reasonText: string; link: string }) {
  const subject = `${o.to} answered your invite`;
  const why =
    o.reasonChip || o.reasonText
      ? `<p style="margin:18px 0 8px;font-size:14px;font-weight:700;color:#6b5561">${esc(o.to)} shared why</p>
${o.reasonChip ? `<p style="margin:0 0 10px;display:inline-block;background:#ffffff;border:2px solid ${INK};border-radius:999px;padding:6px 14px;font-size:15px;font-weight:700">${esc(o.reasonChip)}</p>` : ""}
${o.reasonText ? `<p style="margin:0;padding:12px 16px;border-left:4px solid #FF3D8B;background:#FFF5F9;font-size:16px;font-style:italic">“${esc(o.reasonText)}”</p>` : ""}`
      : "";
  const html = shell(
    `<h1 style="margin:0 0 8px;font-size:30px;line-height:1.1">not this time, and that's ok 🫶</h1>
${why}
<p style="margin:18px 0 0;font-size:16px;line-height:1.5">respect for shooting your shot. seriously. asking takes guts, and you did it kindly.</p>
${button(o.link, "see your answers", "#ffffff")}`,
    o.to,
  );
  const text = `not this time, and that's ok 🫶\n${o.reasonChip ? `\n${o.to} shared why: ${o.reasonChip}` : ""}${o.reasonText ? `\n“${o.reasonText}”` : ""}\n\nrespect for shooting your shot. seriously. asking takes guts, and you did it kindly.\n\nsee your answers: ${o.link}`;
  return { subject, html, text };
}
