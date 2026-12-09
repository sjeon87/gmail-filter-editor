import Markdown from "react-markdown";
import { ArrowLeft } from "lucide-react";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";

interface MarkdownDocumentPageProps {
  title: string;
  markdown: string;
}

export function MarkdownDocumentPage({
  title,
  markdown,
}: MarkdownDocumentPageProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        rightSlot={
          <a
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-card px-3 text-xs font-medium text-ink hover:bg-subtle transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to editor
          </a>
        }
      />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <div className="mb-4">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Gmail Filter Editor
          </a>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
            {title}
          </h1>
        </div>

        <article className="rounded-2xl border border-line bg-card p-6 sm:p-8 shadow-xs">
          <Markdown
            components={{
              h2: ({ children }) => (
                <h2 className="mt-6 first:mt-0 border-b border-line pb-2 text-lg font-semibold tracking-tight text-ink">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="mt-5 text-base font-semibold tracking-tight text-ink">
                  {children}
                </h3>
              ),
              p: ({ children }) => (
                <p className="mt-3 text-sm leading-relaxed text-ink/90">
                  {children}
                </p>
              ),
              ul: ({ children }) => (
                <ul className="mt-3 ml-5 list-disc space-y-1.5 text-sm leading-relaxed text-ink/90">
                  {children}
                </ul>
              ),
              li: ({ children }) => <li>{children}</li>,
              a: ({ children, href, ...props }) => {
                const isExternal = Boolean(href?.startsWith("http"));
                return (
                  <a
                    href={href}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    className="font-medium text-brand underline underline-offset-4 hover:text-brand-hover"
                    {...props}
                  >
                    {children}
                  </a>
                );
              },
            }}
          >
            {markdown}
          </Markdown>
        </article>
      </main>

      <AppFooter />
    </div>
  );
}
