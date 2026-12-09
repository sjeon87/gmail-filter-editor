import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTER_FORM_VALUES,
  FilterFormSchema,
  filterToFormValues,
  formatBytes,
  matchesSearchQuery,
  parseFilterAction,
  serializeFilterPayload,
} from "../transform";
import type { GmailFilter } from "../schemas";

describe("parseFilterAction", () => {
  it("parses system, category, forwarding, and multiple custom labels", () => {
    const parsed = parseFilterAction({
      addLabelIds: [
        "STARRED",
        "IMPORTANT",
        "CATEGORY_UPDATES",
        "Label_1",
        "Label_2",
      ],
      removeLabelIds: ["INBOX", "UNREAD", "SPAM"],
      forward: "forward@example.com",
    });

    expect(parsed).toEqual({
      skipInbox: true,
      markAsRead: true,
      star: true,
      deleteIt: false,
      notSpam: true,
      important: true,
      notImportant: false,
      category: "CATEGORY_UPDATES",
      customLabelIds: ["Label_1", "Label_2"],
      unknownRemoveLabelIds: [],
      forward: "forward@example.com",
    });
  });

  it("parses delete and never-important remove actions", () => {
    const parsed = parseFilterAction({
      addLabelIds: ["TRASH"],
      removeLabelIds: ["IMPORTANT"],
      forward: "",
    });

    expect(parsed.deleteIt).toBe(true);
    expect(parsed.notImportant).toBe(true);
  });
});

describe("FilterFormSchema validation", () => {
  it("rejects empty criteria and empty actions", () => {
    const result = FilterFormSchema.safeParse(DEFAULT_FILTER_FORM_VALUES);
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("from");
      expect(paths).toContain("inboxAction");
    }
  });

  it("rejects checked dropdowns without selections", () => {
    const result = FilterFormSchema.safeParse({
      ...DEFAULT_FILTER_FORM_VALUES,
      from: "boss@example.com",
      addLabel: true,
      categorize: true,
      toForward: true,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("labelId");
      expect(paths).toContain("categoryId");
      expect(paths).toContain("forwardEmail");
    }
  });

  it("rejects invalid or overflowing sizes when size filter is enabled", () => {
    const negativeResult = FilterFormSchema.safeParse({
      ...DEFAULT_FILTER_FORM_VALUES,
      sizeComparison: "larger",
      sizeValue: "-5",
      sizeUnit: "KB",
      markAsRead: true,
    });
    expect(negativeResult.success).toBe(false);

    const overflowResult = FilterFormSchema.safeParse({
      ...DEFAULT_FILTER_FORM_VALUES,
      sizeComparison: "larger",
      sizeValue: "3000",
      sizeUnit: "MB",
      markAsRead: true,
    });
    expect(overflowResult.success).toBe(false);
  });

  it("accepts a valid filter configuration", () => {
    const result = FilterFormSchema.safeParse({
      ...DEFAULT_FILTER_FORM_VALUES,
      from: "billing@service.com",
      sizeComparison: "larger",
      sizeValue: "2",
      sizeUnit: "MB",
      inboxAction: "skipInbox",
      addLabel: true,
      labelId: "Label_9",
    });
    expect(result.success).toBe(true);
  });
});

describe("serializeFilterPayload and filterToFormValues", () => {
  it("serializes minimal Gmail payload omitting unset fields", () => {
    const payload = serializeFilterPayload({
      ...DEFAULT_FILTER_FORM_VALUES,
      from: "  alerts@example.com ",
      sizeComparison: "larger",
      sizeValue: "5",
      sizeUnit: "MB",
      inboxAction: "skipInbox",
      markAsRead: true,
      addLabel: true,
      labelId: "Label_1",
    });

    expect(payload).toEqual({
      criteria: {
        from: "alerts@example.com",
        sizeComparison: "larger",
        size: 5 * 1024 * 1024,
      },
      action: {
        addLabelIds: ["Label_1"],
        removeLabelIds: ["INBOX", "UNREAD"],
      },
    });
  });

  it("round-trips a GmailFilter to form values for duplication", () => {
    const filter: GmailFilter = {
      id: "f1",
      criteria: {
        from: "github.com",
        to: "",
        subject: "PR",
        query: "",
        negatedQuery: "",
        hasAttachment: true,
        excludeChats: false,
        size: 512 * 1024,
        sizeComparison: "smaller",
      },
      action: {
        addLabelIds: ["STARRED", "Label_42", "CATEGORY_UPDATES"],
        removeLabelIds: ["INBOX"],
        forward: "archive@example.com",
      },
    };

    const formValues = filterToFormValues(filter);
    expect(formValues).toEqual({
      from: "github.com",
      to: "",
      subject: "PR",
      query: "",
      negatedQuery: "",
      hasAttachment: true,
      excludeChats: false,
      sizeComparison: "smaller",
      sizeValue: "512",
      sizeUnit: "KB",
      inboxAction: "skipInbox",
      markAsRead: false,
      star: true,
      notSpam: false,
      importance: "none",
      addLabel: true,
      labelId: "Label_42",
      categorize: true,
      categoryId: "CATEGORY_UPDATES",
      toForward: true,
      forwardEmail: "archive@example.com",
    });
  });
});

describe("formatBytes and matchesSearchQuery", () => {
  it("formats byte sizes readably", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MB");
  });

  it("matches criteria, action badges, and resolved custom label names", () => {
    const filter: GmailFilter = {
      id: "f2",
      criteria: {
        from: "noreply@bank.com",
        to: "",
        subject: "Monthly Statement",
        query: "",
        negatedQuery: "",
        hasAttachment: true,
        excludeChats: false,
        size: 0,
        sizeComparison: "unspecified",
      },
      action: {
        addLabelIds: ["Label_7"],
        removeLabelIds: ["INBOX"],
        forward: "",
      },
    };
    const labelMap = new Map([["Label_7", "Finance"]]);

    expect(matchesSearchQuery(filter, "bank.com", labelMap)).toBe(true);
    expect(matchesSearchQuery(filter, "finance", labelMap)).toBe(true);
    expect(matchesSearchQuery(filter, "archive", labelMap)).toBe(true);
    expect(matchesSearchQuery(filter, "unrelated", labelMap)).toBe(false);
  });
});
