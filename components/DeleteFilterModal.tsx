"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { GmailFilter } from "@/lib/gmail/schemas";

interface DeleteFilterModalProps {
  filter: GmailFilter | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}

function summarizeFilter(filter: GmailFilter): string {
  const parts: string[] = [];
  if (filter.criteria.from) parts.push(`From: ${filter.criteria.from}`);
  if (filter.criteria.to) parts.push(`To: ${filter.criteria.to}`);
  if (filter.criteria.subject) parts.push(`Subject: ${filter.criteria.subject}`);
  if (filter.criteria.query) parts.push(`Query: ${filter.criteria.query}`);
  if (parts.length === 0) {
    return `Filter #${filter.id}`;
  }
  return parts.join(" · ");
}

export function DeleteFilterModal({
  filter,
  isDeleting,
  onCancel,
  onConfirm,
}: DeleteFilterModalProps) {
  return (
    <Modal
      open={filter !== null}
      onClose={onCancel}
      title="Delete filter?"
      maxWidthClass="sm:max-w-md"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={isDeleting}>
            Cancel
          </Button>
          {filter && (
            <Button
              variant="danger"
              loading={isDeleting}
              onClick={() => onConfirm(filter.id)}
            >
              Delete filter
            </Button>
          )}
        </>
      }
    >
      {filter && (
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-2 text-sm">
            <p className="text-ink">
              This will permanently remove this filter from your Gmail settings.
            </p>
            <p className="rounded-xl border border-line bg-subtle/60 px-3 py-2 font-mono text-xs text-muted break-words">
              {summarizeFilter(filter)}
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
