import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "neutral"
  | "brand"
  | "blue"
  | "amber"
  | "emerald"
  | "danger"
  | "purple";

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-subtle text-ink border-line",
  brand: "bg-brand-soft text-brand border-brand/20",
  blue: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-900",
  amber:
    "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900",
  emerald:
    "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900",
  danger:
    "bg-danger-soft text-danger border-danger/25",
  purple:
    "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-900",
};

export function Badge({
  variant = "neutral",
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium leading-none",
        BADGE_CLASSES[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
