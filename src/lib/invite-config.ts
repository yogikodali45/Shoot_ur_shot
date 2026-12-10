import { z } from "zod";

/* ---------- option lists (shared by builder + invite player) ---------- */

export const REVEALS = [
  { key: "run", emoji: "💥", label: "straight in", blurb: "no build-up. just the question." },
  { key: "env", emoji: "💌", label: "love letter", blurb: "envelope opens, note slides out." },
  { key: "scr", emoji: "🪙", label: "scratch card", blurb: "they scratch to reveal the ask." },
  { key: "rsn", emoji: "🃏", label: "reasons deck", blurb: "tap thru why it's them." },
  { key: "quiz", emoji: "🧠", label: "pop quiz", blurb: "questions about you two, then the ask." },
] as const;

export const NO_STYLES = [
  { key: "run", emoji: "🏃", label: "runs away", blurb: "dodges their thumb every single time." },
  { key: "shrink", emoji: "🤏", label: "shrinks", blurb: "gets tinier every tap." },
  { key: "guilt", emoji: "🥺", label: "guilt trip", blurb: "“u sure?” → “like SURE sure?”" },
  { key: "flip", emoji: "🔄", label: "turns into yes", blurb: "tap no, it becomes yes." },
  { key: "vanish", emoji: "👻", label: "ghosts you", blurb: "oops, the no button left 👻" },
] as const;

export const THEMES = [
  { key: "bubblegum", label: "bubblegum" },
  { key: "soft", label: "soft girl" },
  { key: "midnight", label: "midnight" },
  { key: "arcade", label: "arcade" },
  { key: "sunset", label: "sunset" },
  { key: "matcha", label: "matcha" },
] as const;

export const STICKER_PACKS = [
  { key: "classics", preview: "💘🧋✨", stickers: ["💘", "🧋", "✨", "💌"] },
  { key: "unhinged", preview: "🐸🍄🌈", stickers: ["🐸", "🍄", "🌈", "🦆"] },
  { key: "soft", preview: "🍓🎀🧸", stickers: ["🍓", "🎀", "🧸", "🌷"] },
  { key: "bold", preview: "🔥💯👀", stickers: ["🔥", "💯", "👀", "⚡"] },
  { key: "none", preview: "none", stickers: [] },
] as const;

export const CELEBRATIONS = [
  { key: "hearts", label: "💕 heart rain", drops: ["💖", "💘", "💗", "💕"] },
  { key: "confetti", label: "🎉 confetti", drops: null },
  { key: "sparkles", label: "✨ sparkles", drops: ["✨", "⭐", "🌟", "💫"] },
  { key: "snacks", label: "🍟 snack rain", drops: ["🍟", "🧋", "🍕", "🍩"] },
] as const;

export const ACTIVITIES = [
  "🧋 boba run",
  "🌅 sunset walk",
  "🕹️ arcade night",
  "🍝 pasta date",
  "🎨 paint night",
  "🛍️ thrift trip",
  "🎬 movie night",
  "🌮 taco crawl",
  "⛸️ ice skating",
  "🧺 picnic",
  "🎤 karaoke",
  "🔭 stargazing",
] as const;

export const DAYS = ["fri", "sat", "sun", "mon", "tue", "wed", "thu"] as const;
export const DAY_NAMES: Record<Day, string> = {
  fri: "friday",
  sat: "saturday",
  sun: "sunday",
  mon: "monday",
  tue: "tuesday",
  wed: "wednesday",
  thu: "thursday",
};

export const TIMES = [
  { key: "morning", emoji: "☀️", label: "morning", approx: "~10am" },
  { key: "afternoon", emoji: "🌤️", label: "afternoon", approx: "~2pm" },
  { key: "golden", emoji: "🌅", label: "golden hour", approx: "~4:30pm" },
  { key: "evening", emoji: "🌆", label: "evening", approx: "~7pm" },
  { key: "late", emoji: "🌙", label: "late night", approx: "~10pm" },
] as const;

export const QUESTION_PRESETS = [
  "will you go on a date with me?",
  "wanna get boba with me?",
  "date? 👉👈",
  "can I take you out this weekend?",
];

export const GUILT_LINES = [
  "no 😶",
  "u sure? 🥺",
  "like SURE sure?",
  "my heart 💔",
  "pls 🥺",
  "last chance",
  "ok fine, yes 💖",
];

export const DECLINE_REASONS = [
  "i'm seeing someone",
  "i see you as a friend",
  "not dating right now",
  "it's a timing thing",
  "ask me again later 👀",
  "rather not say",
];

export const MAX_CUSTOM_ACTIVITIES = 6;

/* ---------- schema ---------- */

const keys = <T extends readonly { key: string }[]>(list: T) =>
  list.map((x) => x.key) as [T[number]["key"], ...T[number]["key"][]];

const text = (max: number) => z.string().trim().max(max);

export const quizQuestionSchema = z.object({
  q: text(60),
  a: text(30),
  b: text(30),
  correct: z.union([z.literal(0), z.literal(1)]),
});

export const inviteConfigSchema = z.object({
  to: text(24).min(1),
  from: text(24).min(1),
  question: text(60).min(1),
  yesText: text(20),
  noText: text(20),
  reveal: z.enum(keys(REVEALS)),
  noStyle: z.enum(keys(NO_STYLES)),
  message: text(300),
  ps: text(90),
  songLink: z
    .string()
    .trim()
    .max(200)
    .refine((s) => s === "" || /^https:\/\//.test(s), "must be an https link"),
  activities: z.array(text(34).min(1)).max(ACTIVITIES.length + MAX_CUSTOM_ACTIVITIES),
  days: z.array(z.enum(DAYS)).max(DAYS.length),
  times: z.array(z.enum(keys(TIMES))).max(TIMES.length),
  theme: z.enum(keys(THEMES)),
  stickers: z.enum(keys(STICKER_PACKS)),
  celebration: z.enum(keys(CELEBRATIONS)),
  reasons: z.array(text(80)).max(4),
  quiz: z.array(quizQuestionSchema).max(3),
});

export type InviteConfig = z.infer<typeof inviteConfigSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type Day = (typeof DAYS)[number];
export type TimeKey = (typeof TIMES)[number]["key"];
export type RevealKey = InviteConfig["reveal"];
export type NoStyleKey = InviteConfig["noStyle"];
export type ThemeKey = InviteConfig["theme"];

export const DEFAULT_CONFIG: InviteConfig = {
  to: "maya",
  from: "jordan",
  question: QUESTION_PRESETS[0],
  yesText: "YES 💖",
  noText: "no 😶",
  reveal: "env",
  noStyle: "run",
  message:
    "ok so i've been meaning to ask for like 3 weeks. you make the 8am lab actually bearable and your playlist is unreasonably good. so…",
  ps: "i already know which boba place 🧋",
  songLink: "",
  activities: [ACTIVITIES[0], ACTIVITIES[1], ACTIVITIES[2], ACTIVITIES[9], ACTIVITIES[10], ACTIVITIES[11]],
  days: ["fri", "sat"],
  times: ["golden", "evening"],
  theme: "bubblegum",
  stickers: "classics",
  celebration: "hearts",
  reasons: [
    "you laugh at my worst jokes",
    "your playlists are elite",
    "every time we talk I lose track of time",
    "",
  ],
  quiz: [
    { q: "where did we first talk?", a: "8am lab", b: "a party", correct: 0 },
    { q: "my go-to boba order?", a: "taro", b: "brown sugar", correct: 1 },
    { q: "", a: "", b: "", correct: 0 },
  ],
};

/* ---------- helpers ---------- */

const EMOJI_LEAD = /^(\p{Extended_Pictographic}️?)\s*(.*)$/u;

/** "🧋 boba run" → { emoji: "🧋", label: "boba run" } */
export function splitEmoji(s: string, fallback = "✨") {
  const m = s.match(EMOJI_LEAD);
  return m ? { emoji: m[1], label: m[2] } : { emoji: fallback, label: s };
}

const DOW: Record<Day, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

/** next upcoming date for a weekday, e.g. "dec 13" (never today) */
export function nextDate(day: Day, from = new Date()) {
  const t = new Date(from);
  t.setHours(12, 0, 0, 0);
  let n = (DOW[day] - t.getDay() + 7) % 7;
  if (n === 0) n = 7;
  t.setDate(t.getDate() + n);
  return t.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toLowerCase();
}

export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export const REPORT_REASONS = [
  "i don't know this person",
  "it feels like harassment",
  "it's spam or a scam",
  "something else",
] as const;
