import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cwd } from "node:process";
import { MarkdownDocumentPage } from "@/components/MarkdownDocumentPage";

export default function PrivacyPage() {
  const content = readFileSync(join(cwd(), "public", "PRIVACY.md"), "utf-8");

  return <MarkdownDocumentPage title="Privacy Policy" markdown={content} />;
}
