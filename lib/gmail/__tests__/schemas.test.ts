import { describe, expect, it } from "vitest";
import {
  FilterListResponseSchema,
  ForwardingAddressListResponseSchema,
  LabelListResponseSchema,
} from "../schemas";

describe("Gmail API Zod schemas", () => {
  it("parses empty object responses gracefully", () => {
    expect(FilterListResponseSchema.parse({})).toEqual({ filter: [] });
    expect(LabelListResponseSchema.parse({})).toEqual({ labels: [] });
    expect(ForwardingAddressListResponseSchema.parse({})).toEqual({
      forwardingAddresses: [],
    });
  });

  it("applies defaults for sparse filter objects", () => {
    const parsed = FilterListResponseSchema.parse({
      filter: [
        {
          id: "abc123",
          criteria: { from: "alerts@example.com" },
          action: { removeLabelIds: ["INBOX"] },
        },
      ],
    });

    expect(parsed.filter).toHaveLength(1);
    expect(parsed.filter[0]).toEqual({
      id: "abc123",
      criteria: {
        from: "alerts@example.com",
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
        addLabelIds: [],
        removeLabelIds: ["INBOX"],
        forward: "",
      },
    });
  });

  it("rejects filters with missing id", () => {
    const result = FilterListResponseSchema.safeParse({
      filter: [{ id: "", criteria: {}, action: {} }],
    });
    expect(result.success).toBe(false);
  });

  it("parses forwarding addresses and labels", () => {
    const addresses = ForwardingAddressListResponseSchema.parse({
      forwardingAddresses: [
        {
          forwardingEmail: "backup@example.com",
          verificationStatus: "accepted",
        },
        {
          forwardingEmail: "pending@example.com",
        },
      ],
    });
    expect(addresses.forwardingAddresses[0]?.verificationStatus).toBe(
      "accepted",
    );
    expect(addresses.forwardingAddresses[1]?.verificationStatus).toBe(
      "verificationStatusUnspecified",
    );

    const labels = LabelListResponseSchema.parse({
      labels: [
        { id: "INBOX", name: "INBOX", type: "system" },
        { id: "Label_42", name: "Receipts", type: "user" },
      ],
    });
    expect(labels.labels).toHaveLength(2);
    expect(labels.labels[1]?.type).toBe("user");
  });
});
