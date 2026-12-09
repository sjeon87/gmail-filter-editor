import { z } from "zod";
import { GMAIL_API_BASE, REQUEST_TIMEOUT_MS } from "./constants";
import { GmailAppError, isAbortLikeError, isGmailAppError } from "./errors";
import {
  FilterListResponseSchema,
  FilterSchema,
  ForwardingAddressListResponseSchema,
  GmailApiErrorBodySchema,
  LabelListResponseSchema,
  type CreateFilterRequest,
  type ForwardingAddress,
  type GmailFilter,
  type GmailLabel,
} from "./schemas";

export interface GmailClientConfig {
  apiKey: string;
  clientId: string;
}

export function getGmailClientConfig(): GmailClientConfig {
  return {
    apiKey: process.env.NEXT_PUBLIC_GCP_API_KEY ?? "",
    clientId: process.env.NEXT_PUBLIC_GCP_CLIENT_ID ?? "",
  };
}

export function buildGmailUrl(path: string, apiKey: string): string {
  const base = `${GMAIL_API_BASE}${path}`;
  if (!apiKey) {
    return base;
  }
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}key=${encodeURIComponent(apiKey)}`;
}

interface LinkedSignalResult {
  signal: AbortSignal;
  didTimeout: () => boolean;
  cleanup: () => void;
}

function createLinkedSignal(
  externalSignal?: AbortSignal,
  timeoutMs = REQUEST_TIMEOUT_MS,
): LinkedSignalResult {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timerId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timerId);
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    },
  };
}

async function extractGoogleErrorMessage(
  response: Response,
): Promise<string | undefined> {
  try {
    const text = await response.text();
    if (!text) return undefined;
    const parsedJson: unknown = JSON.parse(text);
    const parsed = GmailApiErrorBodySchema.safeParse(parsedJson);
    if (parsed.success && parsed.data.error?.message) {
      return parsed.data.error.message;
    }
    return text.slice(0, 200);
  } catch {
    return undefined;
  }
}

function mapHttpError(status: number, detail?: string): GmailAppError {
  if (status === 401) {
    return new GmailAppError({
      code: "TOKEN_EXPIRED",
      status,
      message: "Your Google session has expired. Please sign in again.",
      detail,
      recoverable: true,
    });
  }
  if (status === 403) {
    return new GmailAppError({
      code: "FORBIDDEN",
      status,
      message:
        "Access was denied by Gmail. Ensure required permissions are granted or your account allows this setting.",
      detail,
      recoverable: true,
    });
  }
  if (status === 400) {
    return new GmailAppError({
      code: "BAD_REQUEST",
      status,
      message: detail || "The Gmail API rejected the request parameters.",
      detail,
      recoverable: true,
    });
  }
  if (status === 429) {
    return new GmailAppError({
      code: "RATE_LIMITED",
      status,
      message: "Too many requests to Gmail. Please wait a moment and try again.",
      detail,
      recoverable: true,
    });
  }
  if (status >= 500) {
    return new GmailAppError({
      code: "NETWORK_ERROR",
      status,
      message: "Gmail is temporarily unavailable. Please try again shortly.",
      detail,
      recoverable: true,
    });
  }
  return new GmailAppError({
    code: "UNKNOWN",
    status,
    message: `Gmail request failed with status ${status}.`,
    detail,
    recoverable: true,
  });
}

export interface GmailRequestOptions {
  token: string;
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}

export async function gmailFetch<Output, Def extends z.ZodTypeDef = z.ZodTypeDef, Input = Output>(
  path: string,
  schema: z.ZodType<Output, Def, Input> | null,
  options: GmailRequestOptions,
): Promise<Output> {
  const {
    token,
    method = "GET",
    body,
    signal: externalSignal,
    timeoutMs = REQUEST_TIMEOUT_MS,
    apiKey = getGmailClientConfig().apiKey,
    fetchImpl = fetch,
  } = options;

  const url = buildGmailUrl(path, apiKey);
  const linked = createLinkedSignal(externalSignal, timeoutMs);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: linked.signal,
    });
  } catch (error) {
    linked.cleanup();
    if (linked.didTimeout()) {
      throw new GmailAppError({
        code: "TIMEOUT",
        message: "The request to Gmail timed out. Please try again.",
        recoverable: true,
        cause: error,
      });
    }
    if (isAbortLikeError(error) || externalSignal?.aborted) {
      throw new GmailAppError({
        code: "ABORTED",
        message: "The request was cancelled.",
        recoverable: true,
        cause: error,
      });
    }
    throw new GmailAppError({
      code: "NETWORK_ERROR",
      message: "Network error while contacting Gmail. Check your connection.",
      detail: error instanceof Error ? error.message : undefined,
      recoverable: true,
      cause: error,
    });
  }

  try {
    if (!response.ok) {
      const detail = await extractGoogleErrorMessage(response);
      throw mapHttpError(response.status, detail);
    }

    if (schema === null || response.status === 204) {
      return undefined as Output;
    }

    const text = await response.text();
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : {};
    } catch (error) {
      throw new GmailAppError({
        code: "INVALID_RESPONSE",
        message: "Received malformed JSON from Gmail API.",
        detail: error instanceof Error ? error.message : undefined,
        recoverable: true,
        cause: error,
      });
    }

    const parsed = schema.safeParse(json);
    if (!parsed.success) {
      throw new GmailAppError({
        code: "INVALID_RESPONSE",
        message: "Gmail API returned an unexpected data shape.",
        detail: parsed.error.issues.map((issue) => issue.message).join("; "),
        recoverable: true,
      });
    }

    return parsed.data;
  } finally {
    linked.cleanup();
  }
}

export interface LabelGroups {
  categories: GmailLabel[];
  customLabels: GmailLabel[];
}

export async function fetchLabels(
  token: string,
  options?: Pick<GmailRequestOptions, "signal" | "apiKey" | "fetchImpl" | "timeoutMs">,
): Promise<LabelGroups> {
  const data = await gmailFetch("/users/me/labels", LabelListResponseSchema, {
    token,
    ...options,
  });

  const categories = data.labels.filter((label) =>
    label.id.startsWith("CATEGORY_"),
  );
  const customLabels = data.labels
    .filter((label) => {
      if (label.id.startsWith("CATEGORY_")) {
        return false;
      }
      if (label.type !== undefined) {
        return label.type === "user";
      }
      return label.id !== label.name;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return { categories, customLabels };
}

export async function fetchForwardingAddresses(
  token: string,
  options?: Pick<GmailRequestOptions, "signal" | "apiKey" | "fetchImpl" | "timeoutMs">,
): Promise<ForwardingAddress[]> {
  const data = await gmailFetch(
    "/users/me/settings/forwardingAddresses",
    ForwardingAddressListResponseSchema,
    { token, ...options },
  );

  return data.forwardingAddresses.filter(
    (item) => item.verificationStatus === "accepted",
  );
}

export async function fetchFilters(
  token: string,
  options?: Pick<GmailRequestOptions, "signal" | "apiKey" | "fetchImpl" | "timeoutMs">,
): Promise<GmailFilter[]> {
  const data = await gmailFetch(
    "/users/me/settings/filters",
    FilterListResponseSchema,
    { token, ...options },
  );
  return data.filter;
}

export async function createFilter(
  token: string,
  payload: CreateFilterRequest,
  options?: Pick<GmailRequestOptions, "signal" | "apiKey" | "fetchImpl" | "timeoutMs">,
): Promise<GmailFilter> {
  return gmailFetch("/users/me/settings/filters", FilterSchema, {
    token,
    method: "POST",
    body: payload,
    ...options,
  });
}

export async function deleteFilter(
  token: string,
  id: string,
  options?: Pick<GmailRequestOptions, "signal" | "apiKey" | "fetchImpl" | "timeoutMs">,
): Promise<void> {
  return gmailFetch(
    `/users/me/settings/filters/${encodeURIComponent(id)}`,
    null,
    {
      token,
      method: "DELETE",
      ...options,
    },
  );
}

export interface AllGmailDataResult {
  filters: GmailFilter[];
  categories: GmailLabel[];
  customLabels: GmailLabel[];
  forwardingAddresses: ForwardingAddress[];
  warnings: GmailAppError[];
}

function wrapPartialFailure(
  label: string,
  reason: unknown,
): GmailAppError {
  if (isGmailAppError(reason)) {
    return new GmailAppError({
      code: reason.code,
      status: reason.status,
      message: `${label}: ${reason.message}`,
      detail: reason.detail,
      recoverable: reason.recoverable,
      cause: reason,
    });
  }
  return new GmailAppError({
    code: "UNKNOWN",
    message: `${label}: Failed to load.`,
    detail: reason instanceof Error ? reason.message : undefined,
    recoverable: true,
    cause: reason,
  });
}

export async function fetchAllGmailData(
  token: string,
  options?: Pick<GmailRequestOptions, "signal" | "apiKey" | "fetchImpl" | "timeoutMs">,
): Promise<AllGmailDataResult> {
  const [labelsResult, forwardingResult, filtersResult] =
    await Promise.allSettled([
      fetchLabels(token, options),
      fetchForwardingAddresses(token, options),
      fetchFilters(token, options),
    ]);

  const results = [labelsResult, forwardingResult, filtersResult];
  for (const res of results) {
    if (res.status === "rejected" && isGmailAppError(res.reason)) {
      if (res.reason.code === "TOKEN_EXPIRED" || res.reason.code === "ABORTED") {
        throw res.reason;
      }
    }
  }

  if (results.every((res) => res.status === "rejected")) {
    const firstRejection = filtersResult.status === "rejected"
      ? filtersResult.reason
      : labelsResult.status === "rejected"
        ? labelsResult.reason
        : undefined;
    if (isGmailAppError(firstRejection)) {
      throw firstRejection;
    }
    throw new GmailAppError({
      code: "NETWORK_ERROR",
      message: "Failed to load Gmail settings. Please try again.",
      cause: firstRejection,
    });
  }

  const warnings: GmailAppError[] = [];

  let categories: GmailLabel[] = [];
  let customLabels: GmailLabel[] = [];
  if (labelsResult.status === "fulfilled") {
    categories = labelsResult.value.categories;
    customLabels = labelsResult.value.customLabels;
  } else {
    warnings.push(wrapPartialFailure("Labels", labelsResult.reason));
  }

  let forwardingAddresses: ForwardingAddress[] = [];
  if (forwardingResult.status === "fulfilled") {
    forwardingAddresses = forwardingResult.value;
  } else {
    warnings.push(
      wrapPartialFailure("Forwarding addresses", forwardingResult.reason),
    );
  }

  let filters: GmailFilter[] = [];
  if (filtersResult.status === "fulfilled") {
    filters = filtersResult.value;
  } else {
    warnings.push(wrapPartialFailure("Filters", filtersResult.reason));
  }

  return {
    filters,
    categories,
    customLabels,
    forwardingAddresses,
    warnings,
  };
}
