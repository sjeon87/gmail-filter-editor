import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";

interface AppHeaderProps {
  rightSlot?: ReactNode;
}

export function AppHeader({ rightSlot }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
        <a
          href="/"
          className="inline-flex items-center gap-2.5 text-ink hover:opacity-85 transition-opacity"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-brand-ink shadow-xs">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <span className="text-sm sm:text-base font-semibold tracking-tight">
            Gmail Filter Editor
          </span>
        </a>
        <div className="flex items-center gap-2">{rightSlot}</div>
      </div>
    </header>
  );
}
