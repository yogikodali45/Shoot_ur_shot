import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "terms · shoot ur shot" };

export default function Terms() {
  return (
    <LegalPage title="terms 📜" updated="dec 10, 2026">
      <p>the short version: be kind, be 18+, and respect a no.</p>
      <h2>who can use it</h2>
      <p>you must be 18 or older to make an invite. only send invites to people who are also adults.</p>
      <h2>be kind</h2>
      <ul>
        <li>only send invites to people you actually know and who would be ok getting one.</li>
        <li>no harassment, threats, hate, sexual content, spam, or pretending to be someone else.</li>
        <li>if someone says no or doesn&apos;t answer, that&apos;s the answer. don&apos;t keep sending invites.</li>
      </ul>
      <h2>the no button</h2>
      <p>
        the joke no buttons are for fun. every invite always shows a calm, real way to say no, and it always works.
      </p>
      <h2>reports + take-downs</h2>
      <p>
        anyone who gets an invite can report it. reported invites can be taken down without notice, and we may block
        abuse. you can delete your own invites at any time from your answers page.
      </p>
      <h2>no guarantees</h2>
      <p>
        shoot ur shot is a free hobby project, provided as is. we can&apos;t promise it&apos;ll always be up, that emails
        arrive, or that anyone says yes 🥲. we&apos;re not responsible for what happens on the date itself.
      </p>
      <h2>changes</h2>
      <p>
        we may update these terms. if you keep using the site after that, you accept the new version. see also our{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>
    </LegalPage>
  );
}
