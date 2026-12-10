# shoot ur shot 💘

A playful, mobile-first web app that Gen Z uses to ask someone out with a custom interactive invite. The sender builds an invite in 7 steps, gets a short link + QR code, and sends it. The receiver opens it on their phone, plays through a fun reveal, and answers **yes** (then picks the plan) or **no** (with an optional, kind reason). The sender gets an email and sees every answer on their answers page.

This file is the source of truth for the project. Read it fully before writing code.

---

## 1. Current status

- Done: free accounts created on **GitHub, Vercel, Supabase, Brevo, Cloudflare**. A GitHub repo exists for this project.
- Done (outside this repo): UI design in Claude Design (27 screens, PDF `shoot_ur_shot_1.pdf`), and a working single-file HTML prototype (`docs/ask-out-prototype.html`) that contains the full builder + invite player logic.
- Done: **Phase 0** (Next.js scaffold on Vercel, repo `yogikodali45/Shoot_ur_shot`, Vercel project `sus`).
- Done: **Phase 1** (builder + invite player, preview only; send step shows email + 18+ box, link/QR come in Phase 2).
- Done: **Phase 2** (invites saved in Supabase, short links, QR, OG preview).
- Done: **Phase 3** (answers saved, open tracking).
- Done: **Phase 4** (Brevo YES/NO emails with private answers link).
- Done: **Phase 5** (songs: links only for launch).
- Done: **Phase 6** (answers page).
- Next: **Phase 7** (safety + launch).

Open items to confirm with the owner when relevant:
- Repo name and final app name / `.vercel.app` subdomain.
- The email address to verify as the Brevo sender.

---

## 2. Hard constraints

1. **$0 to launch.** Only free tiers. Do not add any paid service or anything that needs a credit card.
2. **Mobile first.** Most users open invites inside Instagram / Snapchat / TikTok in-app browsers on phones.
3. **A real "no" must always be possible.** The joke No buttons are fun, but after 2 dodged No attempts a calm "honestly, not feeling it" option must appear and always work. The decline flow has no jokes, no guilt, no confetti.
4. **Privacy.** The sender's email and the invite's `manage_token` never reach the receiver's browser. All DB writes go through server API routes.
5. **Secrets only in environment variables** (Vercel + `.env.local`, which is gitignored). Never commit keys.
6. **Light theme only.** No dark mode.
7. Build **phase by phase** (section 9). Each phase must end with something testable on a real phone. Don't jump ahead.

---

## 3. Tech stack (all free tiers)

| Layer | Pick | Free limits / catches |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript + Tailwind CSS | — |
| Hosting | Vercel Hobby | Non-commercial personal use only. Fine while the app is free with no ads |
| DB + file storage | Supabase Free (Postgres + Storage) | 500 MB DB, 1 GB storage, 5 GB egress/month, 2 projects. **Pauses after ~7 days of low activity** → add weekly keep-alive ping (GitHub Actions cron) |
| Email | Brevo Free (transactional API) | 300 emails/day. Works with a verified sender address, no domain needed. (Resend was rejected: its free tier only sends to your own address until you verify an owned domain) |
| Bot protection | Cloudflare Turnstile | Free. Required on "create invite" |
| QR codes | `qrcode` npm package (client side) | — |
| Song links | Spotify / YouTube iframe embeds + oEmbed for title & cover art | No API keys. Spotify plays a 30s preview unless the listener is logged in |
| Song uploads | Supabase Storage, private bucket `songs` | Limit 1 MB and 30 seconds, audio only |
| Calendar | Generate `.ics` file client side | — |

Optional later cost: a custom domain (~$10–15/yr, e.g. `shootyourshot.lol`). Not needed to launch.

---

## 4. Architecture

```
Sender's phone  ──creates invite──▶  Next.js app on Vercel  ◀──opens link, answers──▶  Receiver's phone
                                       │            │
                              reads+writes          on each answer
                                       ▼            ▼
                                   Supabase        Brevo ──answer email + private answers link──▶ Sender
```

- Both phones talk only to the Next.js app. Only server code holds Supabase service key, Brevo key, Turnstile secret.
- Supabase tables have RLS enabled with **no public policies**; API routes use the service role key server-side.

### Routes (suggested)

| Route | Purpose |
|---|---|
| `/` | Landing + builder (7 steps) |
| `/i/[slug]` | The invite the receiver plays |
| `/answers?t=<manage_token>` | Sender's answers list (+ invites remembered in localStorage on that device) |
| `/answers/[slug]?t=...` | Answer detail (yes plan or no reason) |
| `/terms`, `/privacy` | Legal pages |
| `POST /api/invites` | Validate (zod) + Turnstile check + rate limit → insert invite → return `{slug, manageToken}` |
| `GET /api/invites/[slug]` | Public invite config only (never email/token) — or load server-side in the page |
| `POST /api/invites/[slug]/open` | Increment `open_count`, set `first_opened_at` |
| `POST /api/invites/[slug]/answer` | Insert response (one per invite), update status, send Brevo email |
| `POST /api/invites/[slug]/report` | Insert report |
| `POST /api/songs/upload-url` | Signed upload URL for a song clip (validate type/size) |
| `DELETE /api/invites/[slug]?t=...` | Sender deletes invite + song |

### Data model

```sql
invites (
  id uuid pk default gen_random_uuid(),
  slug text unique not null,            -- e.g. 'maya-x7k2' (name + 4 random chars)
  manage_token text unique not null,    -- secret, 32+ random chars
  sender_email text,                    -- server-side only
  config jsonb not null,                -- all builder choices (see section 6)
  song_kind text,                       -- 'link' | 'upload' | null
  song_url text,                        -- spotify/youtube URL if link
  song_path text,                       -- storage path if upload
  status text not null default 'waiting', -- 'waiting' | 'yes' | 'no'
  open_count int not null default 0,
  first_opened_at timestamptz,
  created_at timestamptz default now(),
  answered_at timestamptz
)

responses (
  id uuid pk default gen_random_uuid(),
  invite_id uuid unique references invites(id) on delete cascade, -- one answer per invite
  answer text not null,                 -- 'yes' | 'no'
  activity text, day text, time text,   -- yes path
  reason_chip text, reason_text text,   -- no path (both optional)
  dodged_no int default 0,
  seconds_to_answer int,
  created_at timestamptz default now()
)

reports (
  id uuid pk default gen_random_uuid(),
  invite_id uuid references invites(id) on delete cascade,
  reason text,
  created_at timestamptz default now()
)
```

Storage: private bucket `songs`, object `songs/<invite_id>.<ext>`. Receiver gets a short-lived signed URL.

### Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=        # server only
BREVO_API_KEY=                    # server only
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=shoot ur shot
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=             # server only
NEXT_PUBLIC_APP_URL=              # e.g. https://shootyourshot.vercel.app
```

---

## 5. Design system

Source of truth for visuals: the Claude Design PDF (ask the owner to attach `shoot_ur_shot_1.pdf` if you need to see screens). Summary:

- **Style:** neo-brutalist sticker look. Thick 2–3px black outlines, hard offset shadows with no blur (e.g. `5px 5px 0 #141014`), pill buttons, cards with 20–28px radius, slight rotations on badges/stickers, emoji as stickers.
- **Colors:** bubblegum pink `#FF3D8B` (top bar, invite bg), ink `#141014`, lime `#C8F53A` (primary actions, "you're here" badges), blush page bg `#FFE3EE`, white cards. Active step card gets a pink shadow.
- **Type:** display **Archivo Black**; body **DM Sans** (400/500/700). Lowercase, casual Gen Z microcopy ("ok so…", "no pressure (a little pressure)", "choose violence (cutely)").
- **Accessibility:** touch targets ≥ 44px, text ≥ 13px, inputs 16px (prevents iOS zoom), visible focus, respect `prefers-reduced-motion`.

### Invite themes (receiver side)

| Key | Background | Ink | Yes button | Display font |
|---|---|---|---|---|
| `bubblegum` | `#FF3D8B` | `#141014` | lime `#C8F53A` | Archivo Black |
| `soft` (soft girl) | blush `#FFE0EA` | `#7A2048` | pink `#FF6FA3`, white text | Pacifico |
| `midnight` | navy radial gradient `#2C3170 → #0C0F26` + stars | `#FFF4D6` | gold `#FFCC4D` | DM Serif Display |
| `arcade` | `#0D0D0D` | neon green `#39FF88` | magenta `#FF4FD8` | Press Start 2P (scale down ~0.6) |
| `sunset` | gradient `#FFA23C → #FF4F8B` | `#2B0B16` | pale yellow `#FFF2A8` | Archivo Black |
| `matcha` | `#D4EBC4` | `#1F3A1A` | green `#2F6B2A`, white text | Archivo Black |

Sticker packs: `classics` 💘🧋✨💌 · `unhinged` 🐸🍄🌈🦆 · `soft` 🍓🎀🧸🌷 · `bold` 🔥💯👀⚡ · `none`.
Yes celebrations: `hearts` (💖💘💗💕 rain) · `confetti` (colored squares) · `sparkles` (✨⭐🌟💫) · `snacks` (🍟🧋🍕🍩).

---

## 6. Feature spec

### 6.1 Builder (sender), 7 steps

Desktop: top pink bar (logo "shoot ur shot 💘", 7-segment progress, "🎲 surprise me", "send it →"); left = accordion of step cards (done steps show ✓ + one-line summary + "edit"; current step expanded with "you're here" lime badge); right = sticky phone mockup with **live preview** and "open full preview ↗". Mobile: one step at a time with ← / next →, floating "👀 preview" button opening a full-screen preview ("previewing as maya 👀", replay, back to editing).

1. **who's it for** — their name, your name, the big question (+ preset chips: "will you go on a date with me?", "wanna get boba with me?", "date? 👉👈", "can I take you out this weekend?"), yes button text (default "YES 💖"), no button text (default "no 😶").
2. **how it opens** (cards with thumbnail): `run` 💥 straight in · `env` 💌 love letter (envelope opens, note slides out) · `scr` 🪙 scratch card (scratch canvas to reveal) · `rsn` 🃏 reasons deck (up to 4 reasons, one card at a time) · `quiz` 🧠 pop quiz (up to 3 questions, 2 answers each, mark correct one; playful feedback either way).
3. **the no button's personality**: `run` 🏃 runs away (moves randomly on tap/hover, Yes grows) · `shrink` 🤏 shrinks each tap until gone · `guilt` 🥺 text cycles "u sure? 🥺" → "like SURE sure?" → "my heart 💔" → "pls 🥺" → "last chance" → "ok fine, yes 💖" (then counts as yes) · `flip` 🔄 turns into Yes · `vanish` 👻 disappears ("oops, the no button left 👻").
4. **your message** — note (max 300, shown first / in the letter), p.s. (shown only after yes), song: toggle **paste a link** (Spotify/YouTube, show recognized song card with title/artist/art via oEmbed) or **upload a clip** (drop zone "mp3, up to 30s", then mini player with play/pause, "trim", remove).
5. **the date menu** — activity chips (multi-select): 🧋 boba run, 🌅 sunset walk, 🕹️ arcade night, 🍝 pasta date, 🎨 paint night, 🛍️ thrift trip, 🎬 movie night, 🌮 taco crawl, ⛸️ ice skating, 🧺 picnic, 🎤 karaoke, 🔭 stargazing, + up to 6 custom. Days: fri sat sun mon tue wed thu. Times: ☀️ morning ~10am, 🌤️ afternoon ~2pm, 🌅 golden hour ~4:30pm, 🌆 evening ~7pm, 🌙 late night ~10pm. An empty row skips that question for the receiver.
6. **the look** — theme (mini phone thumbnails), sticker pack, yes celebration.
7. **send it** — email field "where should we tell you their answer? 📬" (helper: "you'll get an email the second they answer, yes or no. never shown to them."), 18+ / terms checkbox, Turnstile, then: short link (`/i/maya-x7k2`, "live now ●"), QR card ("scan to open 📱", "⬇️ save QR"), "🔗 copy link", "copy link + text 💬" (text: "ok don't laugh but i made u something 👉 <link>"), share shortcuts (Insta DM / Snapchat / iMessage — copy + open app where possible), "← edit stuff", "🎲 make another". Also save `{slug, manageToken}` to localStorage.

### 6.2 Invite (receiver) — screens in order

If an uploaded song exists: pill at top "🎵 tap anywhere to play our song" → after first tap "🎵 now playing · tap to mute" (looping).

1. **Intro** depends on reveal style, e.g. love letter: pill "from: jordan 💌", "maya, you've got mail", envelope, "tap to open ✨", "sealed with questionable courage" → letter ("📬 opened. no going back ✨", "dear maya,", note, "— jordan 💘", "keep reading →").
2. **The ask**: big emoji, "hey maya, <question>", huge YES button, small tilted No button with chosen personality, footer "no pressure (a little pressure)". After dodges: pill "nice try 😌" + "dodged no clicks: N". After 2 dodges: underlined "honestly, not feeling it" link.
3. **Yes**: celebration rain, pill "jordan is screaming rn 📣", "wait you said yes", "it's official official 💖", "ok what are we doing? →".
4. **Activity picker**: progress dots "1 of 3", "what are we doing?", "jordan made a menu. you pick 👇", 2-column emoji tiles + "you pick 🤷", "next →".
5. **Day + time**: "last bit, promise", pill "🧋 boba run, locked", "which day?" tiles with real upcoming dates (e.g. "saturday / dec 13") + "you pick 🤷"; "what time?" rows with approx times + "you pick 🤷 · surprise me"; "lock it in 🔒".
6. **It's a date**: "it's a date 💖", plan card (icon, activity, day+date, time), lime p.s. card "p.s. from jordan", song card (embedded player if link), "send my answer to jordan 💌" (this POSTs the answer), "jordan gets it instantly. act natural.", "make a story card 📸".
7. **Story card** (9:16, screenshot-able): "shoot ur shot 💘" pill, lime starburst "it's official ✨", huge "MAYA SAID YES 🎉", "the plan" card, "~~no 😶~~ after 4 dodged No clicks", footer "make yours at shootyourshot".

**Decline path** (calm, fewer stickers, no confetti):
- "that's totally ok 🫶", "thanks for being honest. want to tell jordan why? totally optional."
- Reason chips (single select, optional): "i'm seeing someone", "i see you as a friend", "not dating right now", "it's a timing thing", "ask me again later 👀", "rather not say"; textarea "or say it your way (optional)" (max 200).
- "send my answer to jordan" + "wait, go back".
- Confirmation: "sent with kindness 💛", "jordan will get your answer. no awkwardness required.", card previewing what jordan sees, "you can close this tab whenever."

Already-answered invites show a friendly "you already answered 💌" screen.

### 6.3 Emails (Brevo, 600px, mobile friendly)

- **YES** — subject "maya said YES 💖". "it's official ✨", "ok breathe. here's the plan.", what/when/time rows, "she dodged the no button 4 times — it never stood a chance 🏃", button "make the story card 📸" (→ answers detail). Footer: "you're getting this because you sent an invite on shoot ur shot. maya never sees your email."
- **NO** — subject "maya answered your invite". "not this time, and that's ok 🫶", "maya shared why" + reason chip + quoted text (if any), "respect for shooting your shot. seriously. asking takes guts, and you did it kindly.", button "see your answers". No jokes, no confetti.

### 6.4 Answers page (sender)

- Header "shoot ur shot 💘" + "+ new invite"; "4 shots taken 🎯"; filter chips all / waiting 👀 / yes 💖 / not this time 🫶.
- Rows: avatar initial, name, status pill, question, meta ("answered today, 3:42pm" / "opened 3× · no answer yet" / "sent 2h ago · not opened yet").
- Yes detail: plan, "4× dodged the no button", "1m 48s from opening to yes", "make the story card 📸", "📅 add to calendar" (.ics).
- No detail: reason chip + quote, kind message ("you asked kindly and they answered kindly. that's a good outcome."), "back to answers".

---

## 7. Safety rules

- Real no always available (see constraint 3). Never shame or guilt in the decline path.
- "Report this invite" link on every invite; owner can take invites down (set status / delete).
- Rate limit invite creation (e.g. 5/hour per IP, stored in Supabase), Turnstile on create.
- 18+ checkbox + terms/privacy pages before sending. No public profiles, no anonymous messaging, no search for users.
- Validate everything server-side with zod; escape all user text (React does by default — never use `dangerouslySetInnerHTML` with user content).
- Song uploads: audio MIME only, ≤ 1 MB, ≤ 30 s; songs of deleted invites are deleted.

---

## 8. Reference: the prototype

`docs/ask-out-prototype.html` is a single-file, working prototype (open it in a browser). Reuse its logic, rewrite it as clean React/TypeScript components:
- `play(stage, config, mode)` — the whole invite player: reveal intros, No-button personalities, decline path, yes celebration, pickers, done screen, story card.
- Builder state shape `d` and option lists `FMT`, `NOB`, `TH`, `ST`, `FX`, `ACTS`, `DAYS`, `TIMES`, `QPRE`, `GUILT`, `REASONS`.
- In the prototype the invite is encoded into the URL hash and emails are simulated. In the real app, invites live in Supabase and links are short slugs.

---

## 9. Build plan (do in order)

### Phase 0 — Accounts + empty app
- [x] Free accounts: GitHub, Vercel, Supabase, Brevo, Cloudflare
- [x] `create-next-app` with TypeScript, Tailwind, App Router, ESLint; push to the repo
- [x] Connect repo to Vercel (auto deploy on push)
- [x] `.env.example` with the variable names (real values go in Vercel env vars)
Done when: a branded "hello" page loads at the `.vercel.app` URL.

### Phase 1 — Builder + invite screens (no backend)
- [x] Design tokens in Tailwind config, fonts via `next/font`
- [x] 7-step builder per 6.1 with live phone preview (desktop) and full-screen preview (mobile)
- [x] Invite player components per 6.2, all 5 reveal styles, 5 No personalities, decline path, 6 themes, stickers, celebrations
Done when: you can build an invite and play it in the preview on the live site.

### Phase 2 — Save invites, short links, QR
- [x] Supabase tables + RLS (no public policies) — `supabase/schema.sql`, run in SQL Editor
- [x] `POST /api/invites` with zod + Turnstile + rate limit; slug generator
- [x] `/i/[slug]` loads config server-side and plays it
- [x] QR code + save QR; Open Graph image for link previews in DMs
Done when: scanning the QR with a phone plays the invite.

### Phase 3 — Record answers
- [x] `responses` table; answer endpoint (one per invite); open tracking; dodged count; seconds to answer
Done when: answering on a phone creates a row in Supabase.

### Phase 4 — Emails
- [x] Brevo transactional API with verified sender; YES and NO templates per 6.3
- [x] Email includes private answers link with `manage_token`
Done when: an answer lands in the sender's inbox within a minute.

### Phase 5 — Songs
- [x] Link mode with oEmbed card + embed player
- [x] Upload mode to Supabase Storage (limits), background playback after first tap — built, but **switched off for launch** (owner chose links only; `SONG_UPLOADS_ENABLED` in `lib/song.ts`)
Done when: both play on a real phone.

### Phase 6 — Answers page
- [x] `/answers` via token + localStorage list; detail pages; story card; `.ics`; delete invite
Done when: the sender sees every invite's status from the email link or the same phone.

### Phase 7 — Safety + launch
- [x] Terms, privacy, 18+ checkbox, report flow, take-down (3 reports auto-hide; owner can set status `removed` in Supabase)
- [x] Weekly Supabase keep-alive (GitHub Actions cron hitting `/api/health`, mon + thu)
- [ ] Test on iPhone + Android, inside Instagram/Snapchat/TikTok in-app browsers
- [ ] Usage alerts on in Supabase, Brevo, Vercel
Done when: 10 friends send and answer real invites without help.

---

## 10. Staying at $0 — limits to watch

| Limit | Free amount | Means | When close |
|---|---|---|---|
| Brevo | 300 emails/day | ~300 answered invites/day | Paid Brevo, or domain + Resend |
| Supabase storage | 1 GB | ~1,000 song clips at 1 MB | Delete clips older than 30 days |
| Supabase egress | 5 GB/month | ~5,000 uploaded-song plays | Prefer song links |
| Supabase pausing | after ~7 quiet days | site breaks | weekly keep-alive |
| Vercel Hobby | non-commercial | fine while free, no ads | Vercel Pro or Cloudflare before monetizing |

---

## 11. How to work on this project

- Work one phase at a time; at the end of each phase, list what to test on a phone and update the checkboxes in section 9.
- Keep components small: `components/builder/*`, `components/invite/*`, `lib/invite-config.ts` (types + zod schema shared by client and server), `lib/supabase-server.ts`, `lib/email/*`.
- Ask the owner before: adding any new external service, changing the stack, or anything that could cost money.
- Never print or commit secret keys. Tell the owner which env var to set and where.
