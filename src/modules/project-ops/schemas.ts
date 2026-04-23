import { z } from "zod";

const uuidSchema = z.string().uuid();
const isoDateTimeSchema = z.string().datetime({ offset: true });
const currencySchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(z.string().regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code"));
const nonNegativeAmountSchema = z.number().finite().min(0).multipleOf(0.01);

export const projectParamsSchema = z.object({
  projectId: uuidSchema
});

export const meetingParamsSchema = projectParamsSchema.extend({
  meetingId: uuidSchema
});

export const deadlineParamsSchema = projectParamsSchema.extend({
  deadlineId: uuidSchema
});

export const subscriptionParamsSchema = projectParamsSchema.extend({
  subscriptionId: uuidSchema
});

export const projectOpsListQuerySchema = z.object({
  from: isoDateTimeSchema.optional(),
  to: isoDateTimeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).optional()
});

export const calendarQuerySchema = z
  .object({
    from: isoDateTimeSchema.optional(),
    to: isoDateTimeSchema.optional(),
    month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
    projectId: uuidSchema.optional()
  })
  .superRefine((value, ctx) => {
    if (value.month && (value.from || value.to)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "month cannot be combined with from/to",
        path: ["month"]
      });
    }
    if ((value.from && !value.to) || (!value.from && value.to)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "from and to must be provided together",
        path: ["from"]
      });
    }
  });

export const createMeetingSchema = z
  .object({
    title: z.string().trim().min(1),
    description: z.string().trim().max(5000).nullable().optional(),
    eventType: z.enum(["standup", "review", "client", "meeting", "milestone", "demo", "other"]),
    startsAt: isoDateTimeSchema,
    endsAt: isoDateTimeSchema.nullable().optional(),
    timezone: z.string().trim().min(1).max(100).nullable().optional(),
    linkedRefType: z.string().trim().max(100).nullable().optional(),
    linkedRefId: z.string().trim().max(255).nullable().optional(),
    isAllDay: z.boolean().optional().default(false)
  })
  .superRefine((value, ctx) => {
    if (value.endsAt && new Date(value.endsAt).getTime() < new Date(value.startsAt).getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "endsAt must be after startsAt",
        path: ["endsAt"]
      });
    }
  });

export const updateMeetingSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    eventType: z.enum(["standup", "review", "client", "meeting", "milestone", "demo", "other"]).optional(),
    startsAt: isoDateTimeSchema.optional(),
    endsAt: isoDateTimeSchema.nullable().optional(),
    timezone: z.string().trim().min(1).max(100).nullable().optional(),
    linkedRefType: z.string().trim().max(100).nullable().optional(),
    linkedRefId: z.string().trim().max(255).nullable().optional(),
    isAllDay: z.boolean().optional()
  })
  .superRefine((value, ctx) => {
    if (value.startsAt && value.endsAt && new Date(value.endsAt).getTime() < new Date(value.startsAt).getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "endsAt must be after startsAt",
        path: ["endsAt"]
      });
    }
  });

export const createDeadlineSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().max(5000).nullable().optional(),
  dueAt: isoDateTimeSchema,
  status: z.enum(["on_track", "at_risk", "critical", "completed"]),
  linkedRefType: z.string().trim().max(100).nullable().optional(),
  linkedRefId: z.string().trim().max(255).nullable().optional()
});

export const updateDeadlineSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  dueAt: isoDateTimeSchema.optional(),
  status: z.enum(["on_track", "at_risk", "critical", "completed"]).optional(),
  linkedRefType: z.string().trim().max(100).nullable().optional(),
  linkedRefId: z.string().trim().max(255).nullable().optional()
});

export const updateFinancialSummarySchema = z.object({
  currency: currencySchema.optional(),
  budgetAmount: nonNegativeAmountSchema.nullable().optional(),
  spentAmount: nonNegativeAmountSchema.optional(),
  notes: z.string().trim().max(5000).nullable().optional()
});

export const createSubscriptionSchema = z.object({
  name: z.string().trim().min(1),
  category: z.string().trim().min(1),
  cost: nonNegativeAmountSchema,
  billingType: z.enum(["monthly", "annual", "per_transaction", "one_time", "usage_based"]),
  status: z.enum(["active", "paused", "cancelled"]),
  provider: z.string().trim().max(255).nullable().optional(),
  externalRef: z.string().trim().max(255).nullable().optional(),
  renewsAt: isoDateTimeSchema.nullable().optional()
});

export const updateSubscriptionSchema = createSubscriptionSchema.partial();
