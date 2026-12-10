/** Build an .ics for the date. day looks like "saturday, dec 13"; time like "🌅 golden hour · ~4:30pm". */
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function planDate(day: string | null, time: string | null, answeredAt: string): { start: Date; allDay: boolean } | null {
  const m = day?.match(/,\s*([a-z]{3})\s+(\d{1,2})/i);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].toLowerCase());
  if (month < 0) return null;
  const ref = new Date(answeredAt);
  let year = ref.getFullYear();
  if (month < ref.getMonth() - 1) year += 1; // e.g. answered in dec for a jan date
  const start = new Date(year, month, Number(m[2]), 12, 0, 0);
  const t = time?.match(/~(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if (!t) return { start, allDay: true };
  let h = Number(t[1]) % 12;
  if (t[3].toLowerCase() === "pm") h += 12;
  start.setHours(h, Number(t[2] ?? 0), 0, 0);
  return { start, allDay: false };
}

const pad = (n: number) => String(n).padStart(2, "0");
const local = (d: Date) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
const dateOnly = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const escText = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

export function makeIcs(o: { title: string; description: string; start: Date; allDay: boolean; uid: string }) {
  const end = new Date(o.start);
  if (o.allDay) end.setDate(end.getDate() + 1);
  else end.setHours(end.getHours() + 2);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//shoot ur shot//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${o.uid}@shootyourshot`,
    `DTSTAMP:${stamp}`,
    o.allDay ? `DTSTART;VALUE=DATE:${dateOnly(o.start)}` : `DTSTART:${local(o.start)}`,
    o.allDay ? `DTEND;VALUE=DATE:${dateOnly(end)}` : `DTEND:${local(end)}`,
    `SUMMARY:${escText(o.title)}`,
    `DESCRIPTION:${escText(o.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
