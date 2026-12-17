import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cwd } from "node:process";
import type { Metadata } from "next";
import { MarkdownDocumentPage } from "@/components/MarkdownDocumentPage";

export const metadata: Metadata = {
  title: "Help & Usage",
  description:
    "Learn how to sign in, view, create, duplicate, and delete Gmail filters using Gmail Filter Editor.",
  alternates: {
    canonical: "/help",
  },
};

export default function HelpPage() {
  const content = readFileSync(join(cwd(), "public", "README.md"), "utf-8");

  return <MarkdownDocumentPage title="Help & Usage" markdown={content} />;
}
