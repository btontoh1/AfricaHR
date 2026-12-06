import { z } from 'zod';

export const kpiScorecardLineFormSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  measurementMethod: z.string().min(1, 'Measurement method is required').max(500),
  targetDescription: z.string().min(1, 'Target is required').max(200),
  weight: z.string().min(1, 'Required'),
  evidenceRequired: z.boolean(),
  attributableToStaffByDefault: z.boolean(),
});

export type KpiScorecardLineFormValues = z.infer<typeof kpiScorecardLineFormSchema>;

export const kpiScorecardTemplateFormSchema = z.object({
  organizationId: z.string().min(1, 'Organization is required'),
  name: z.string().min(1, 'Name is required').max(200),
  description: z.string().max(2000).optional().or(z.literal('')),
  authorityNotes: z.string().max(2000).optional().or(z.literal('')),
  lines: z.array(kpiScorecardLineFormSchema).min(1, 'Add at least one KPI line'),
});

export type KpiScorecardTemplateFormValues = z.infer<typeof kpiScorecardTemplateFormSchema>;

/** Client-side preview only - the backend re-validates the weight sum
 * (see KpiScorecardTemplateService), so this never needs to match
 * byte-for-byte, just give the person filling the form a live number. */
export function previewWeightTotal(lines: KpiScorecardLineFormValues[]): number {
  return lines.reduce((sum, line) => sum + (Number(line.weight) || 0), 0);
}
