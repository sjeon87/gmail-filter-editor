import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cwd } from "node:process";
import type { Metadata } from "next";
import { MarkdownDocumentPage } from "@/components/MarkdownDocumentPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy for Gmail Filter Editor. All tokens and Gmail filter rules stay in browser memory only.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  const content = readFileSync(join(cwd(), "public", "PRIVACY.md"), "utf-8");

  return <MarkdownDocumentPage title="Privacy Policy" markdown={content} />;
}
