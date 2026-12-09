export const IMPORTANT = "IMPORTANT";
export const INBOX = "INBOX";
export const SPAM = "SPAM";
export const STARRED = "STARRED";
export const TRASH = "TRASH";
export const UNREAD = "UNREAD";

export const CATEGORY_ID_NAMES = {
  CATEGORY_PERSONAL: "Personal",
  CATEGORY_SOCIAL: "Social",
  CATEGORY_UPDATES: "Updates",
  CATEGORY_FORUMS: "Forums",
  CATEGORY_PROMOTIONS: "Promotions",
} as const;

export const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.settings.basic",
  "https://www.googleapis.com/auth/gmail.labels",
] as const;

export const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1";

export const SIZE_UNITS = ["B", "KB", "MB"] as const;
export type SizeUnit = (typeof SIZE_UNITS)[number];

export const SIZE_UNIT_MULTIPLIERS: Record<SizeUnit, number> = {
  B: 1,
  KB: 1024,
  MB: 1024 * 1024,
} as const;

export const MAX_GMAIL_FILTER_BYTES = 2_147_483_647;

export const REQUEST_TIMEOUT_MS = 15_000;
