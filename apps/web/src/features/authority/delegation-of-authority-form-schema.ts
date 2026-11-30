import { z } from 'zod';

export const delegationOfAuthorityLimitFormSchema = z
  .object({
    decisionType: z.string().min(1, 'Decision type is required').max(200),
    authorityLevel: z.enum(['NONE', 'UP_TO_LIMIT', 'UNLIMITED']),
    limitAmount: z.string().optional(),
    currency: z.string().optional(),
    notes: z.string().max(500).optional().or(z.literal('')),
  })
  .refine(
    (line) =>
      line.authorityLevel === 'UP_TO_LIMIT'
        ? Boolean(line.limitAmount) && Number(line.limitAmount) > 0 && Boolean(line.currency)
        : !line.limitAmount && !line.currency,
    {
      message: 'An amount and currency are required (and only used) when the authority level is "Up to a limit"',
      path: ['limitAmount'],
    },
  );

export type DelegationOfAuthorityLimitFormValues = z.infer<typeof delegationOfAuthorityLimitFormSchema>;

export const delegationOfAuthorityFormSchema = z.object({
  organizationId: z.string().min(1, 'Organization is required'),
  roleName: z.string().min(1, 'Role is required').max(200),
  notes: z.string().max(2000).optional().or(z.literal('')),
  limits: z.array(delegationOfAuthorityLimitFormSchema).min(1, 'Add at least one decision type'),
});

export type DelegationOfAuthorityFormValues = z.infer<typeof delegationOfAuthorityFormSchema>;
