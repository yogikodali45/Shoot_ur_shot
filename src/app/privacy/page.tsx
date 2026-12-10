import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "privacy · shoot ur shot" };

export default function Privacy() {
  return (
    <LegalPage title="privacy 🔒" updated="dec 10, 2026">
      <p>we keep as little as possible, and we never sell anything.</p>
      <h2>what we store</h2>
      <ul>
        <li>
          <b>if you make an invite:</b> what you put in it (names, question, note, p.s., song link, date options, look)
          and your email, so we can tell you their answer.
        </li>
        <li>
          <b>if you answer one:</b> your answer, the plan you picked or the reason you chose to share, how many times you
          dodged the no button, and how long you took. there are no accounts and we don&apos;t ask for your email.
        </li>
        <li>how many times an invite was opened, and when.</li>
        <li>
          for spam protection, a scrambled (hashed) version of your IP address when you create an invite. we never store
          the raw IP.
        </li>
      </ul>
      <h2>who sees what</h2>
      <ul>
        <li>the person you invite never sees your email.</li>
        <li>only the sender (with their private link) can see the answer.</li>
        <li>there are no public profiles and no search.</li>
      </ul>
      <h2>services we use</h2>
      <p>
        vercel (hosting), supabase (database), brevo (sending the answer email), cloudflare turnstile (bot check). if you
        add a spotify or youtube song, their player loads from their site and follows their privacy rules.
      </p>
      <h2>deleting</h2>
      <p>
        delete any invite from your answers page. it removes the invite and its answer right away. for anything else,
        report the invite or reply to an answer email.
      </p>
      <h2>on this device</h2>
      <p>
        we save the private links to invites you made in your browser&apos;s local storage, so your answers page works
        on this phone. no tracking cookies, no ads.
      </p>
    </LegalPage>
  );
}
