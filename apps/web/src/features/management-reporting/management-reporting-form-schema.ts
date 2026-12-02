import { z } from 'zod';

export const meetingMinutesFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  meetingDate: z.string().min(1, 'Meeting date is required'),
  attendees: z.string().max(2000).optional().or(z.literal('')),
  notes: z.string().max(10000).optional().or(z.literal('')),
});

export type MeetingMinutesFormValues = z.infer<typeof meetingMinutesFormSchema>;

export const decisionFormSchema = z.object({
  decisionText: z.string().min(1, 'Decision is required').max(2000),
  ownerEmployeeId: z.string().optional().or(z.literal('')),
  dueDate: z.string().optional().or(z.literal('')),
});

export type DecisionFormValues = z.infer<typeof decisionFormSchema>;

export const correspondenceFormSchema = z.object({
  direction: z.enum(['INBOUND', 'OUTBOUND']),
  counterpart: z.string().min(1, 'Counterpart is required').max(200),
  subject: z.string().min(1, 'Subject is required').max(200),
  correspondenceDate: z.string().min(1, 'Date is required'),
  summary: z.string().max(5000).optional().or(z.literal('')),
  ownerEmployeeId: z.string().optional().or(z.literal('')),
  status: z.enum(['OPEN', 'CLOSED']),
});

export type CorrespondenceFormValues = z.infer<typeof correspondenceFormSchema>;
