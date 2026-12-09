import { describe, expect, it, vi } from "vitest";
import {
  buildGmailUrl,
  createFilter,
  deleteFilter,
  fetchAllGmailData,
  fetchFilters,
  fetchLabels,
} from "../client";
import { isGmailAppError } from "../errors";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("buildGmailUrl", () => {
  it("appends key parameter only when apiKey is non-empty", () => {
    expect(buildGmailUrl("/users/me/labels", "")).toBe(
      "https://gmail.googleapis.com/gmail/v1/users/me/labels",
    );
    expect(buildGmailUrl("/users/me/labels", "abc 123")).toBe(
      "https://gmail.googleapis.com/gmail/v1/users/me/labels?key=abc%20123",
    );
  });
});

describe("Gmail REST client", () => {
  it("fetches and partitions labels cleanly", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        labels: [
          { id: "INBOX", name: "INBOX", type: "system" },
          { id: "CATEGORY_SOCIAL", name: "CATEGORY_SOCIAL", type: "system" },
          { id: "Label_2", name: "Work", type: "user" },
          { id: "Label_1", name: "Alpha", type: "user" },
        ],
      }),
    );

    const res = await fetchLabels("tok-123", {
      apiKey: "key-1",
      fetchImpl: fetchMock,
    });

    expect(res.categories).toEqual([
      { id: "CATEGORY_SOCIAL", name: "CATEGORY_SOCIAL", type: "system" },
    ]);
    expect(res.customLabels).toEqual([
      { id: "Label_1", name: "Alpha", type: "user" },
      { id: "Label_2", name: "Work", type: "user" },
    ]);

    const [calledUrl, init] = fetchMock.mock.calls[0]!;
    expect(calledUrl).toBe(
      "https://gmail.googleapis.com/gmail/v1/users/me/labels?key=key-1",
    );
    expect(init?.headers).toEqual({ Authorization: "Bearer tok-123" });
  });

  it("handles 204 empty response on deleteFilter", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(
      deleteFilter("tok-123", "filter/1", {
        apiKey: "",
        fetchImpl: fetchMock,
      }),
    ).resolves.toBeUndefined();

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://gmail.googleapis.com/gmail/v1/users/me/settings/filters/filter%2F1",
    );
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("DELETE");
  });

  it("creates a filter via POST and validates the response", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      jsonResponse({
        id: "new-filter-1",
        criteria: { from: "ci@example.com" },
        action: { removeLabelIds: ["INBOX"] },
      }),
    );

    const created = await createFilter(
      "tok-123",
      {
        criteria: { from: "ci@example.com" },
        action: { removeLabelIds: ["INBOX"] },
      },
      { apiKey: "", fetchImpl: fetchMock },
    );

    expect(created.id).toBe("new-filter-1");
    expect(created.criteria.from).toBe("ci@example.com");
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("POST");
  });

  it("maps HTTP status codes to typed GmailAppError instances", async () => {
    const cases: Array<{ status: number; expectedCode: string }> = [
      { status: 401, expectedCode: "TOKEN_EXPIRED" },
      { status: 403, expectedCode: "FORBIDDEN" },
      { status: 400, expectedCode: "BAD_REQUEST" },
      { status: 429, expectedCode: "RATE_LIMITED" },
      { status: 503, expectedCode: "NETWORK_ERROR" },
    ];

    for (const testCase of cases) {
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
        jsonResponse(
          { error: { code: testCase.status, message: "API detail" } },
          testCase.status,
        ),
      );

      let caught: unknown;
      try {
        await fetchFilters("tok", { apiKey: "", fetchImpl: fetchMock });
      } catch (err) {
        caught = err;
      }

      expect(isGmailAppError(caught)).toBe(true);
      if (isGmailAppError(caught)) {
        expect(caught.code).toBe(testCase.expectedCode);
        expect(caught.detail).toBe("API detail");
      }
    }
  });

  it("throws INVALID_RESPONSE on malformed JSON payloads", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("{not-json", { status: 200 }));

    let caught: unknown;
    try {
      await fetchFilters("tok", { apiKey: "", fetchImpl: fetchMock });
    } catch (err) {
      caught = err;
    }

    expect(isGmailAppError(caught)).toBe(true);
    if (isGmailAppError(caught)) {
      expect(caught.code).toBe("INVALID_RESPONSE");
    }
  });

  it("degrades gracefully when forwarding addresses fail with 403", async () => {
    const fetchMock = vi.fn<typeof fetch>((input) => {
      const url = String(input);
      if (url.includes("/labels")) {
        return Promise.resolve(jsonResponse({ labels: [] }));
      }
      if (url.includes("/forwardingAddresses")) {
        return Promise.resolve(
          jsonResponse({ error: { message: "Forbidden" } }, 403),
        );
      }
      return Promise.resolve(
        jsonResponse({
          filter: [{ id: "f1", criteria: { from: "a@b.com" }, action: {} }],
        }),
      );
    });

    const data = await fetchAllGmailData("tok", {
      apiKey: "",
      fetchImpl: fetchMock,
    });

    expect(data.filters).toHaveLength(1);
    expect(data.forwardingAddresses).toEqual([]);
    expect(data.warnings).toHaveLength(1);
    expect(data.warnings[0]?.code).toBe("FORBIDDEN");
  });

  it("throws immediately if any parallel request returns 401 TOKEN_EXPIRED", async () => {
    const fetchMock = vi.fn<typeof fetch>((input) => {
      const url = String(input);
      if (url.includes("/labels")) {
        return Promise.resolve(jsonResponse({ labels: [] }));
      }
      if (url.includes("/forwardingAddresses")) {
        return Promise.resolve(jsonResponse({}, 401));
      }
      return Promise.resolve(jsonResponse({ filter: [] }));
    });

    let caught: unknown;
    try {
      await fetchAllGmailData("tok", { apiKey: "", fetchImpl: fetchMock });
    } catch (err) {
      caught = err;
    }

    expect(isGmailAppError(caught)).toBe(true);
    if (isGmailAppError(caught)) {
      expect(caught.code).toBe("TOKEN_EXPIRED");
    }
  });
});
