import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cwd } from "node:process";
import { MarkdownDocumentPage } from "@/components/MarkdownDocumentPage";

export default function HelpPage() {
  const content = readFileSync(join(cwd(), "public", "README.md"), "utf-8");

  return <MarkdownDocumentPage title="Help & Usage" markdown={content} />;
}
