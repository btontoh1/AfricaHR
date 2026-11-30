import { z } from 'zod';

export const hrCaseRecordFormSchema = z.object({
  employeeId: z.string().min(1, 'Employee is required'),
  category: z.string().min(1, 'Category is required').max(200),
  summary: z.string().min(1, 'Summary is required').max(500),
  details: z.string().max(10000).optional().or(z.literal('')),
});

export type HrCaseRecordFormValues = z.infer<typeof hrCaseRecordFormSchema>;
