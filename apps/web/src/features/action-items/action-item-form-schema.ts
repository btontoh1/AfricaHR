import { z } from 'zod';

export const actionItemFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(5000).optional().or(z.literal('')),
  assignedToEmployeeId: z.string().min(1, 'Assignee is required'),
  dueDate: z.string().min(1, 'Due date is required'),
});

export type ActionItemFormValues = z.infer<typeof actionItemFormSchema>;
