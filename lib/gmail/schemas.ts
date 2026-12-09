import { z } from "zod";

export const LabelSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.enum(["system", "user"]).optional(),
});

export const LabelListResponseSchema = z.object({
  labels: z.array(LabelSchema).default([]),
});

export const ForwardingAddressSchema = z.object({
  forwardingEmail: z.string().min(1),
  verificationStatus: z
    .enum(["verificationStatusUnspecified", "accepted", "pending"])
    .default("verificationStatusUnspecified"),
});

export const ForwardingAddressListResponseSchema = z.object({
  forwardingAddresses: z.array(ForwardingAddressSchema).default([]),
});

export const SizeComparisonSchema = z.enum([
  "unspecified",
  "larger",
  "smaller",
]);

export const CriteriaSchema = z.object({
  from: z.string().default(""),
  to: z.string().default(""),
  subject: z.string().default(""),
  query: z.string().default(""),
  negatedQuery: z.string().default(""),
  hasAttachment: z.boolean().default(false),
  excludeChats: z.boolean().default(false),
  size: z.coerce.number().int().min(0).default(0),
  sizeComparison: SizeComparisonSchema.default("unspecified"),
});

export const ActionSchema = z.object({
  addLabelIds: z.array(z.string()).default([]),
  removeLabelIds: z.array(z.string()).default([]),
  forward: z.string().default(""),
});

export const FilterSchema = z.object({
  id: z.string().min(1),
  criteria: CriteriaSchema.default({}),
  action: ActionSchema.default({}),
});

export const FilterListResponseSchema = z.object({
  filter: z.array(FilterSchema).default([]),
});

export const GmailApiErrorBodySchema = z.object({
  error: z
    .object({
      code: z.number().optional(),
      message: z.string().optional(),
      status: z.string().optional(),
    })
    .optional(),
});

export type GmailLabel = z.infer<typeof LabelSchema>;
export type ForwardingAddress = z.infer<typeof ForwardingAddressSchema>;
export type SizeComparison = z.infer<typeof SizeComparisonSchema>;
export type FilterCriteria = z.infer<typeof CriteriaSchema>;
export type FilterAction = z.infer<typeof ActionSchema>;
export type GmailFilter = z.infer<typeof FilterSchema>;

export interface CreateFilterRequest {
  criteria: Partial<FilterCriteria>;
  action: {
    addLabelIds?: string[];
    removeLabelIds?: string[];
    forward?: string;
  };
}
