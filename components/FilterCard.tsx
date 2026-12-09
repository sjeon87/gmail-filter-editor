import {
  Archive,
  BookmarkCheck,
  BookmarkMinus,
  Copy,
  Folder,
  Forward,
  MailOpen,
  Paperclip,
  Scale,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CATEGORY_ID_NAMES } from "@/lib/gmail/constants";
import type { GmailFilter } from "@/lib/gmail/schemas";
import { formatBytes, parseFilterAction } from "@/lib/gmail/transform";

interface FilterCardProps {
  filter: GmailFilter;
  labelMap: ReadonlyMap<string, string>;
  isDeleting: boolean;
  onDuplicate: (filter: GmailFilter) => void;
  onRequestDelete: (filter: GmailFilter) => void;
}

interface CriterionRow {
  key: string;
  label: string;
  value: string;
}

function getCriterionRows(filter: GmailFilter): CriterionRow[] {
  const { criteria } = filter;
  const rows: CriterionRow[] = [];

  if (criteria.from) rows.push({ key: "from", label: "From", value: criteria.from });
  if (criteria.to) rows.push({ key: "to", label: "To", value: criteria.to });
  if (criteria.subject) {
    rows.push({ key: "subject", label: "Subject", value: criteria.subject });
  }
  if (criteria.query) {
    rows.push({ key: "query", label: "Has words", value: criteria.query });
  }
  if (criteria.negatedQuery) {
    rows.push({
      key: "negatedQuery",
      label: "Doesn't have",
      value: criteria.negatedQuery,
    });
  }
  return rows;
}

export function FilterCard({
  filter,
  labelMap,
  isDeleting,
  onDuplicate,
  onRequestDelete,
}: FilterCardProps) {
  const criterionRows = getCriterionRows(filter);
  const parsed = parseFilterAction(filter.action);
  const { criteria } = filter;

  const hasSizeCriterion =
    criteria.sizeComparison !== "unspecified" && criteria.size > 0;
  const hasAnyCriterionDisplay =
    criterionRows.length > 0 ||
    criteria.hasAttachment ||
    criteria.excludeChats ||
    hasSizeCriterion;

  const categoryName = parsed.category
    ? (CATEGORY_ID_NAMES[
        parsed.category as keyof typeof CATEGORY_ID_NAMES
      ] ?? parsed.category)
    : null;

  return (
    <article className="rounded-2xl border border-line bg-card shadow-xs transition-shadow hover:shadow-sm">
      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2 md:gap-6">
        <div className="space-y-2.5 min-w-0">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Matches
          </h3>

          {!hasAnyCriterionDisplay ? (
            <p className="text-xs text-muted italic">No criteria specified</p>
          ) : (
            <dl className="space-y-1.5 text-sm">
              {criterionRows.map((row) => (
                <div
                  key={row.key}
                  className="flex items-baseline gap-2 min-w-0"
                >
                  <dt className="shrink-0 text-xs font-medium text-muted w-22">
                    {row.label}
                  </dt>
                  <dd className="min-w-0 flex-1 font-mono text-xs text-ink break-words bg-subtle/70 rounded-md px-2 py-0.5">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {(criteria.hasAttachment ||
            criteria.excludeChats ||
            hasSizeCriterion) && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {criteria.hasAttachment && (
                <Badge variant="neutral">
                  <Paperclip className="h-3 w-3" />
                  Has attachment
                </Badge>
              )}
              {criteria.excludeChats && (
                <Badge variant="neutral">Exclude chats</Badge>
              )}
              {hasSizeCriterion && (
                <Badge variant="neutral">
                  <Scale className="h-3 w-3" />
                  {criteria.sizeComparison === "larger" ? ">" : "<"}{" "}
                  {formatBytes(criteria.size)}
                </Badge>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2.5 min-w-0 border-t border-line pt-3.5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Then
          </h3>

          <div className="flex flex-wrap gap-1.5">
            {parsed.skipInbox && (
              <Badge variant="blue">
                <Archive className="h-3 w-3" />
                Skip Inbox
              </Badge>
            )}
            {parsed.deleteIt && (
              <Badge variant="danger">
                <Trash2 className="h-3 w-3" />
                Delete it
              </Badge>
            )}
            {parsed.markAsRead && (
              <Badge variant="neutral">
                <MailOpen className="h-3 w-3" />
                Mark as read
              </Badge>
            )}
            {parsed.star && (
              <Badge variant="amber">
                <Star className="h-3 w-3" />
                Star it
              </Badge>
            )}
            {parsed.notSpam && (
              <Badge variant="emerald">
                <ShieldCheck className="h-3 w-3" />
                Never Spam
              </Badge>
            )}
            {parsed.important && (
              <Badge variant="amber">
                <BookmarkCheck className="h-3 w-3" />
                Always important
              </Badge>
            )}
            {parsed.notImportant && (
              <Badge variant="neutral">
                <BookmarkMinus className="h-3 w-3" />
                Never important
              </Badge>
            )}
            {categoryName && (
              <Badge variant="purple">
                <Folder className="h-3 w-3" />
                Category: {categoryName}
              </Badge>
            )}
            {parsed.customLabelIds.map((labelId) => (
              <Badge key={labelId} variant="brand">
                <Tag className="h-3 w-3" />
                {labelMap.get(labelId) ?? `Unknown label (${labelId})`}
              </Badge>
            ))}
            {parsed.forward && (
              <Badge variant="blue">
                <Forward className="h-3 w-3" />
                Forward: {parsed.forward}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-line bg-surface/50 px-4 py-2.5 rounded-b-2xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDuplicate(filter)}
          disabled={isDeleting}
        >
          <Copy className="h-3.5 w-3.5" />
          Duplicate
        </Button>
        <Button
          variant="dangerGhost"
          size="sm"
          onClick={() => onRequestDelete(filter)}
          loading={isDeleting}
          aria-label="Delete filter"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </div>
    </article>
  );
}
