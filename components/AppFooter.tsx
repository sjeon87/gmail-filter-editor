export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-card/60">
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted sm:flex-row">
        <p className="text-center sm:text-left">
          Tokens &amp; filter rules stay in browser memory only.
        </p>
        <nav
          aria-label="Footer links"
          className="flex flex-wrap items-center justify-center gap-5"
        >
          <a href="/help" className="hover:text-ink transition-colors">
            Help
          </a>
          <a href="/privacy" className="hover:text-ink transition-colors">
            Privacy Policy
          </a>
          <a
            href="https://github.com/somidad/gmail-filter-editor"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-ink transition-colors"
          >
            GitHub
          </a>
          <a
            href="https://buymeacoffee.com/somidad"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-ink transition-colors"
          >
            Support me
          </a>
        </nav>
      </div>
    </footer>
  );
}
