import type { Metadata } from "next";
import { AnswersList } from "@/components/answers/AnswersList";

export const metadata: Metadata = { title: "your shots 🎯 · shoot ur shot", robots: { index: false, follow: false } };

export default function AnswersPage() {
  return <AnswersList />;
}
