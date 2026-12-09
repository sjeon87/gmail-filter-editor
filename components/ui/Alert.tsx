import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertVariant = "error" | "warning" | "info";

interface AlertProps {
  variant?: AlertVariant;
  title: string;
  description?: string;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const ALERT_CLASSES: Record<AlertVariant, string> = {
  error:
    "border-danger/30 bg-danger-soft text-danger",
  warning:
    "border-warning/30 bg-warning-soft text-warning",
  info:
    "border-line bg-card text-ink",
};

const ALERT_ICONS: Record<AlertVariant, typeof AlertCircle> = {
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function Alert({
  variant = "error",
  title,
  description,
  action,
  onDismiss,
  className,
}: AlertProps) {
  const Icon = ALERT_ICONS[variant];

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        ALERT_CLASSES[variant],
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium leading-snug">{title}</p>
        {description && (
          <p className="text-xs opacity-90 break-words leading-relaxed">
            {description}
          </p>
        )}
        {action && <div className="pt-1.5">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="rounded-lg p-1 opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
