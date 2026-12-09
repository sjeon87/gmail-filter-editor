import { describe, expect, it } from "vitest";
import { GmailAppError } from "@/lib/gmail/errors";
import type { GmailFilter } from "@/lib/gmail/schemas";
import { gmailReducer, INITIAL_GMAIL_APP_STATE } from "../gmailStore";

const SAMPLE_FILTER: GmailFilter = {
  id: "filter-1",
  criteria: {
    from: "news@example.com",
    to: "",
    subject: "",
    query: "",
    negatedQuery: "",
    hasAttachment: false,
    excludeChats: false,
    size: 0,
    sizeComparison: "unspecified",
  },
  action: {
    addLabelIds: ["Label_1"],
    removeLabelIds: ["INBOX"],
    forward: "",
  },
};

describe("gmailReducer", () => {
  it("handles auth lifecycle and sync transitions", () => {
    let state = gmailReducer(INITIAL_GMAIL_APP_STATE, { type: "GIS_READY" });
    expect(state.auth.status).toBe("signed_out");

    state = gmailReducer(state, { type: "AUTH_START" });
    expect(state.auth.status).toBe("authenticating");

    state = gmailReducer(state, {
      type: "AUTH_SUCCESS",
      accessToken: "token-abc",
      expiresAt: 9_999_999,
    });
    expect(state.auth.status).toBe("authenticated");

    state = gmailReducer(state, { type: "SYNC_START", syncId: 1 });
    expect(state.data.loadStatus).toBe("loading");

    state = gmailReducer(state, {
      type: "SYNC_SUCCESS",
      syncId: 1,
      filters: [SAMPLE_FILTER],
      categories: [{ id: "CATEGORY_SOCIAL", name: "CATEGORY_SOCIAL" }],
      customLabels: [{ id: "Label_1", name: "Newsletter" }],
      forwardingAddresses: [
        {
          forwardingEmail: "me@backup.com",
          verificationStatus: "accepted",
        },
      ],
      warnings: [],
      syncedAt: 1000,
    });

    expect(state.data.loadStatus).toBe("ready");
    expect(state.data.filters).toHaveLength(1);
    expect(state.data.forwardingAddresses).toHaveLength(1);
  });

  it("drops stale sync responses with outdated syncId", () => {
    let state = gmailReducer(INITIAL_GMAIL_APP_STATE, {
      type: "AUTH_SUCCESS",
      accessToken: "token-abc",
      expiresAt: 9_999_999,
    });
    state = gmailReducer(state, { type: "SYNC_START", syncId: 1 });
    state = gmailReducer(state, { type: "SYNC_START", syncId: 2 });

    const afterStale = gmailReducer(state, {
      type: "SYNC_SUCCESS",
      syncId: 1,
      filters: [SAMPLE_FILTER],
      categories: [],
      customLabels: [],
      forwardingAddresses: [],
      warnings: [],
      syncedAt: 1000,
    });

    expect(afterStale.data.filters).toEqual([]);
    expect(afterStale.data.loadStatus).toBe("loading");
  });

  it("atomically clears all user data on SIGN_OUT and AUTH_EXPIRED", () => {
    let state = gmailReducer(INITIAL_GMAIL_APP_STATE, {
      type: "AUTH_SUCCESS",
      accessToken: "token-abc",
      expiresAt: 9_999_999,
    });
    state = gmailReducer(state, { type: "SYNC_START", syncId: 1 });
    state = gmailReducer(state, {
      type: "SYNC_SUCCESS",
      syncId: 1,
      filters: [SAMPLE_FILTER],
      categories: [{ id: "CATEGORY_PERSONAL", name: "CATEGORY_PERSONAL" }],
      customLabels: [{ id: "Label_1", name: "Work" }],
      forwardingAddresses: [
        {
          forwardingEmail: "fwd@example.com",
          verificationStatus: "accepted",
        },
      ],
      warnings: [],
      syncedAt: 2000,
    });

    const signedOut = gmailReducer(state, { type: "SIGN_OUT" });
    expect(signedOut.auth.status).toBe("signed_out");
    expect(signedOut.data.filters).toEqual([]);
    expect(signedOut.data.categories).toEqual([]);
    expect(signedOut.data.customLabels).toEqual([]);
    expect(signedOut.data.forwardingAddresses).toEqual([]);
    expect(signedOut.data.lastSyncedAt).toBeNull();

    const expired = gmailReducer(state, {
      type: "AUTH_EXPIRED",
      error: new GmailAppError({
        code: "TOKEN_EXPIRED",
        message: "Expired",
      }),
    });
    expect(expired.auth.status).toBe("expired");
    expect(expired.data.filters).toEqual([]);
    expect(expired.data.forwardingAddresses).toEqual([]);
  });

  it("handles create and delete mutations cleanly", () => {
    let state = gmailReducer(INITIAL_GMAIL_APP_STATE, {
      type: "AUTH_SUCCESS",
      accessToken: "token-abc",
      expiresAt: 9_999_999,
    });

    state = gmailReducer(state, { type: "CREATE_START" });
    expect(state.mutations.creating).toBe(true);

    state = gmailReducer(state, { type: "CREATE_SUCCESS", filter: SAMPLE_FILTER });
    expect(state.mutations.creating).toBe(false);
    expect(state.data.filters).toEqual([SAMPLE_FILTER]);

    state = gmailReducer(state, { type: "DELETE_START", id: "filter-1" });
    expect(state.mutations.deletingIds["filter-1"]).toBe(true);

    state = gmailReducer(state, { type: "DELETE_SUCCESS", id: "filter-1" });
    expect(state.mutations.deletingIds["filter-1"]).toBeUndefined();
    expect(state.data.filters).toEqual([]);
  });
});
