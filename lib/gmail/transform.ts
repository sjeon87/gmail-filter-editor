import { z } from "zod";
import {
  CATEGORY_ID_NAMES,
  IMPORTANT,
  INBOX,
  MAX_GMAIL_FILTER_BYTES,
  SIZE_UNIT_MULTIPLIERS,
  SIZE_UNITS,
  SPAM,
  STARRED,
  TRASH,
  UNREAD,
  type SizeUnit,
} from "./constants";
import {
  SizeComparisonSchema,
  type CreateFilterRequest,
  type FilterAction,
  type GmailFilter,
} from "./schemas";

export interface ParsedAction {
  skipInbox: boolean;
  markAsRead: boolean;
  star: boolean;
  deleteIt: boolean;
  notSpam: boolean;
  important: boolean;
  notImportant: boolean;
  category: string | null;
  customLabelIds: string[];
  unknownRemoveLabelIds: string[];
  forward: string;
}

export function parseFilterAction(action: FilterAction): ParsedAction {
  const parsed: ParsedAction = {
    skipInbox: false,
    markAsRead: false,
    star: false,
    deleteIt: false,
    notSpam: false,
    important: false,
    notImportant: false,
    category: null,
    customLabelIds: [],
    unknownRemoveLabelIds: [],
    forward: action.forward ?? "",
  };

  for (const label of action.addLabelIds ?? []) {
    if (label === STARRED) {
      parsed.star = true;
    } else if (label === TRASH) {
      parsed.deleteIt = true;
    } else if (label === IMPORTANT) {
      parsed.important = true;
    } else if (label in CATEGORY_ID_NAMES) {
      parsed.category = label;
    } else if (label.length > 0) {
      parsed.customLabelIds.push(label);
    }
  }

  for (const label of action.removeLabelIds ?? []) {
    if (label === INBOX) {
      parsed.skipInbox = true;
    } else if (label === UNREAD) {
      parsed.markAsRead = true;
    } else if (label === SPAM) {
      parsed.notSpam = true;
    } else if (label === IMPORTANT) {
      parsed.notImportant = true;
    } else if (label.length > 0) {
      parsed.unknownRemoveLabelIds.push(label);
    }
  }

  return parsed;
}

export const InboxActionSchema = z.enum(["none", "skipInbox", "deleteIt"]);
export const ImportanceActionSchema = z.enum([
  "none",
  "important",
  "notImportant",
]);
export const SizeUnitSchema = z.enum(SIZE_UNITS);

const FilterFormBaseSchema = z.object({
  from: z.string(),
  to: z.string(),
  subject: z.string(),
  query: z.string(),
  negatedQuery: z.string(),
  hasAttachment: z.boolean(),
  excludeChats: z.boolean(),
  sizeComparison: SizeComparisonSchema,
  sizeValue: z.string(),
  sizeUnit: SizeUnitSchema,

  inboxAction: InboxActionSchema,
  markAsRead: z.boolean(),
  star: z.boolean(),
  notSpam: z.boolean(),
  importance: ImportanceActionSchema,
  addLabel: z.boolean(),
  labelId: z.string(),
  categorize: z.boolean(),
  categoryId: z.string(),
  toForward: z.boolean(),
  forwardEmail: z.string(),
});

export type FilterFormValues = z.infer<typeof FilterFormBaseSchema>;

export const DEFAULT_FILTER_FORM_VALUES: FilterFormValues = {
  from: "",
  to: "",
  subject: "",
  query: "",
  negatedQuery: "",
  hasAttachment: false,
  excludeChats: false,
  sizeComparison: "unspecified",
  sizeValue: "",
  sizeUnit: "KB",

  inboxAction: "none",
  markAsRead: false,
  star: false,
  notSpam: false,
  importance: "none",
  addLabel: false,
  labelId: "",
  categorize: false,
  categoryId: "",
  toForward: false,
  forwardEmail: "",
};

export function parseSizeBytes(
  sizeValue: string,
  sizeUnit: SizeUnit,
): number | null {
  const trimmed = sizeValue.trim();
  if (!trimmed) {
    return null;
  }
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return null;
  }
  const bytes = Math.round(numeric * SIZE_UNIT_MULTIPLIERS[sizeUnit]);
  if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > MAX_GMAIL_FILTER_BYTES) {
    return null;
  }
  return bytes;
}

export function hasAnyCriterion(values: FilterFormValues): boolean {
  return (
    values.from.trim().length > 0 ||
    values.to.trim().length > 0 ||
    values.subject.trim().length > 0 ||
    values.query.trim().length > 0 ||
    values.negatedQuery.trim().length > 0 ||
    values.hasAttachment ||
    values.excludeChats ||
    values.sizeComparison !== "unspecified"
  );
}

export function hasAnyAction(values: FilterFormValues): boolean {
  return (
    values.inboxAction !== "none" ||
    values.markAsRead ||
    values.star ||
    values.notSpam ||
    values.importance !== "none" ||
    values.addLabel ||
    values.categorize ||
    values.toForward
  );
}

export const FilterFormSchema = FilterFormBaseSchema.superRefine((values, ctx) => {
  if (!hasAnyCriterion(values)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["from"],
      message: "Specify at least one search criterion to match emails.",
    });
  }

  if (values.sizeComparison !== "unspecified") {
    const bytes = parseSizeBytes(values.sizeValue, values.sizeUnit);
    if (bytes === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sizeValue"],
        message: "Enter a valid positive file size (up to 2 GB).",
      });
    }
  }

  if (!hasAnyAction(values)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["inboxAction"],
      message: "Select at least one action to apply to matching emails.",
    });
  }

  if (values.addLabel && !values.labelId.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["labelId"],
      message: "Choose a label to apply.",
    });
  }

  if (values.categorize && !values.categoryId.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["categoryId"],
      message: "Choose a category to assign.",
    });
  }

  if (values.toForward && !values.forwardEmail.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["forwardEmail"],
      message: "Choose a verified forwarding address.",
    });
  }
});

export function serializeFilterPayload(
  values: FilterFormValues,
): CreateFilterRequest {
  const criteria: CreateFilterRequest["criteria"] = {};

  const from = values.from.trim();
  const to = values.to.trim();
  const subject = values.subject.trim();
  const query = values.query.trim();
  const negatedQuery = values.negatedQuery.trim();

  if (from) criteria.from = from;
  if (to) criteria.to = to;
  if (subject) criteria.subject = subject;
  if (query) criteria.query = query;
  if (negatedQuery) criteria.negatedQuery = negatedQuery;
  if (values.hasAttachment) criteria.hasAttachment = true;
  if (values.excludeChats) criteria.excludeChats = true;

  if (values.sizeComparison !== "unspecified") {
    const bytes = parseSizeBytes(values.sizeValue, values.sizeUnit);
    if (bytes !== null) {
      criteria.sizeComparison = values.sizeComparison;
      criteria.size = bytes;
    }
  }

  const addLabelIds: string[] = [];
  const removeLabelIds: string[] = [];

  if (values.inboxAction === "skipInbox") {
    removeLabelIds.push(INBOX);
  } else if (values.inboxAction === "deleteIt") {
    addLabelIds.push(TRASH);
  }

  if (values.markAsRead) {
    removeLabelIds.push(UNREAD);
  }
  if (values.star) {
    addLabelIds.push(STARRED);
  }
  if (values.notSpam) {
    removeLabelIds.push(SPAM);
  }

  if (values.importance === "important") {
    addLabelIds.push(IMPORTANT);
  } else if (values.importance === "notImportant") {
    removeLabelIds.push(IMPORTANT);
  }

  if (values.addLabel && values.labelId.trim()) {
    addLabelIds.push(values.labelId.trim());
  }
  if (values.categorize && values.categoryId.trim()) {
    addLabelIds.push(values.categoryId.trim());
  }

  const action: CreateFilterRequest["action"] = {};
  if (addLabelIds.length > 0) action.addLabelIds = addLabelIds;
  if (removeLabelIds.length > 0) action.removeLabelIds = removeLabelIds;
  if (values.toForward && values.forwardEmail.trim()) {
    action.forward = values.forwardEmail.trim();
  }

  return { criteria, action };
}

function bytesToBestUnit(bytes: number): { value: string; unit: SizeUnit } {
  if (bytes <= 0) {
    return { value: "", unit: "KB" };
  }
  if (bytes >= SIZE_UNIT_MULTIPLIERS.MB && bytes % SIZE_UNIT_MULTIPLIERS.MB === 0) {
    return { value: String(bytes / SIZE_UNIT_MULTIPLIERS.MB), unit: "MB" };
  }
  if (bytes >= SIZE_UNIT_MULTIPLIERS.KB && bytes % SIZE_UNIT_MULTIPLIERS.KB === 0) {
    return { value: String(bytes / SIZE_UNIT_MULTIPLIERS.KB), unit: "KB" };
  }
  return { value: String(bytes), unit: "B" };
}

export function filterToFormValues(filter: GmailFilter): FilterFormValues {
  const parsed = parseFilterAction(filter.action);
  const sizeParts =
    filter.criteria.sizeComparison !== "unspecified" && filter.criteria.size > 0
      ? bytesToBestUnit(filter.criteria.size)
      : { value: "", unit: "KB" as SizeUnit };

  const firstLabel = parsed.customLabelIds[0] ?? "";
  const category = parsed.category ?? "";
  const forward = parsed.forward.trim();

  return {
    from: filter.criteria.from,
    to: filter.criteria.to,
    subject: filter.criteria.subject,
    query: filter.criteria.query,
    negatedQuery: filter.criteria.negatedQuery,
    hasAttachment: filter.criteria.hasAttachment,
    excludeChats: filter.criteria.excludeChats,
    sizeComparison: filter.criteria.sizeComparison,
    sizeValue: sizeParts.value,
    sizeUnit: sizeParts.unit,

    inboxAction: parsed.deleteIt
      ? "deleteIt"
      : parsed.skipInbox
        ? "skipInbox"
        : "none",
    markAsRead: parsed.markAsRead,
    star: parsed.star,
    notSpam: parsed.notSpam,
    importance: parsed.important
      ? "important"
      : parsed.notImportant
        ? "notImportant"
        : "none",
    addLabel: firstLabel.length > 0,
    labelId: firstLabel,
    categorize: category.length > 0,
    categoryId: category,
    toForward: forward.length > 0,
    forwardEmail: forward,
  };
}

export function countActiveCriteria(values: FilterFormValues): number {
  let count = 0;
  if (values.from.trim()) count += 1;
  if (values.to.trim()) count += 1;
  if (values.subject.trim()) count += 1;
  if (values.query.trim()) count += 1;
  if (values.negatedQuery.trim()) count += 1;
  if (values.hasAttachment) count += 1;
  if (values.excludeChats) count += 1;
  if (values.sizeComparison !== "unspecified") count += 1;
  return count;
}

export function countActiveActions(values: FilterFormValues): number {
  let count = 0;
  if (values.inboxAction !== "none") count += 1;
  if (values.markAsRead) count += 1;
  if (values.star) count += 1;
  if (values.notSpam) count += 1;
  if (values.importance !== "none") count += 1;
  if (values.addLabel) count += 1;
  if (values.categorize) count += 1;
  if (values.toForward) count += 1;
  return count;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  if (bytes >= SIZE_UNIT_MULTIPLIERS.MB) {
    const mb = bytes / SIZE_UNIT_MULTIPLIERS.MB;
    return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`;
  }
  if (bytes >= SIZE_UNIT_MULTIPLIERS.KB) {
    const kb = bytes / SIZE_UNIT_MULTIPLIERS.KB;
    return `${Number.isInteger(kb) ? kb : kb.toFixed(1)} KB`;
  }
  return `${bytes} B`;
}

export function matchesSearchQuery(
  filter: GmailFilter,
  rawQuery: string,
  labelMap: ReadonlyMap<string, string>,
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return true;
  }

  const parsed = parseFilterAction(filter.action);
  const parts: string[] = [
    filter.criteria.from,
    filter.criteria.to,
    filter.criteria.subject,
    filter.criteria.query,
    filter.criteria.negatedQuery,
    parsed.forward,
  ];

  if (filter.criteria.hasAttachment) {
    parts.push("has attachment");
  }
  if (filter.criteria.excludeChats) {
    parts.push("exclude chats");
  }
  if (filter.criteria.sizeComparison !== "unspecified" && filter.criteria.size > 0) {
    parts.push(
      filter.criteria.sizeComparison,
      String(filter.criteria.size),
      formatBytes(filter.criteria.size),
    );
  }
  if (parsed.skipInbox) parts.push("skip inbox archive");
  if (parsed.markAsRead) parts.push("mark as read");
  if (parsed.star) parts.push("star");
  if (parsed.deleteIt) parts.push("delete trash");
  if (parsed.notSpam) parts.push("never spam");
  if (parsed.important) parts.push("always important");
  if (parsed.notImportant) parts.push("never important");

  if (parsed.category) {
    const categoryName =
      CATEGORY_ID_NAMES[parsed.category as keyof typeof CATEGORY_ID_NAMES] ??
      parsed.category;
    parts.push(categoryName);
  }

  for (const labelId of parsed.customLabelIds) {
    parts.push(labelMap.get(labelId) ?? labelId);
  }

  return parts.some((part) => part.toLowerCase().includes(q));
}
