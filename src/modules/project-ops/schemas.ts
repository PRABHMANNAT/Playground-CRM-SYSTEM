import { z } from "zod";

const uuidSchema = z.string().uuid();
const isoDateTimeSchema = z.string().datetime({ offset: true });
const monthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/)
  .refine((value) => {
    const [, monthString] = value.split("-");
    const month = Number(monthString);
    return month >= 1 && month <= 12;
  }, "month must be between 01 and 12");
const currencySchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(z.string().regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code"));
const nonNegativeAmountSchema = z
  .number()
  .finite()
  .min(0)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-9, {
    message: "Amount must have at most 2 decimal places"
  });

function requireAtLeastOneField<T extends z.ZodTypeAny>(schema: T) {
  return schema.refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided"
  });
}

function validateRange(
  value: { from?: string; to?: string },
  ctx: z.RefinementCtx,
  options: { maxDays: number }
) {
  if (!value.from || !value.to) {
    return;
  }

  const from = new Date(value.from);
  const to = new Date(value.to);
  if (to.getTime() < from.getTime()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "to must be after from",
      path: ["to"]
    });
    return;
  }

  const maxRangeMs = options.maxDays * 24 * 60 * 60 * 1000;
  if (to.getTime() - from.getTime() > maxRangeMs) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Range cannot exceed ${options.maxDays} days`,
      path: ["to"]
    });
  }
}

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

export const projectOpsListQuerySchema = z
  .object({
    from: isoDateTimeSchema.optional(),
    to: isoDateTimeSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).optional()
  })
  .superRefine((value, ctx) => {
    if ((value.from && !value.to) || (!value.from && value.to)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "from and to must be provided together",
        path: ["from"]
      });
      return;
    }

    validateRange(value, ctx, { maxDays: 93 });
  });

export const calendarQuerySchema = z
  .object({
    from: isoDateTimeSchema.optional(),
    to: isoDateTimeSchema.optional(),
    month: monthSchema.optional(),
    projectId: uuidSchema.optional()
  })
  .superRefine((value, ctx) => {
    if (value.month && (value.from || value.to)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "month cannot be combined with from/to",
        path: ["month"]
      });
      return;
    }
    if ((value.from && !value.to) || (!value.from && value.to)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "from and to must be provided together",
        path: ["from"]
      });
      return;
    }

    validateRange(value, ctx, { maxDays: 93 });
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

export const updateMeetingSchema = requireAtLeastOneField(
  z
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
    })
);

export const createDeadlineSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().max(5000).nullable().optional(),
  dueAt: isoDateTimeSchema,
  status: z.enum(["on_track", "at_risk", "critical", "completed"]),
  linkedRefType: z.string().trim().max(100).nullable().optional(),
  linkedRefId: z.string().trim().max(255).nullable().optional()
});

export const updateDeadlineSchema = requireAtLeastOneField(
  z.object({
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    dueAt: isoDateTimeSchema.optional(),
    status: z.enum(["on_track", "at_risk", "critical", "completed"]).optional(),
    linkedRefType: z.string().trim().max(100).nullable().optional(),
    linkedRefId: z.string().trim().max(255).nullable().optional()
  })
);

export const updateFinancialSummarySchema = requireAtLeastOneField(
  z.object({
    currency: currencySchema.optional(),
    budgetAmount: nonNegativeAmountSchema.nullable().optional(),
    spentAmount: nonNegativeAmountSchema.optional(),
    notes: z.string().trim().max(5000).nullable().optional()
  })
);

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

export const updateSubscriptionSchema = requireAtLeastOneField(createSubscriptionSchema.partial());
