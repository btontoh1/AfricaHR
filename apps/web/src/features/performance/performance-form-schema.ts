import { z } from 'zod';

const GOAL_STATUSES = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
const GOAL_PERSPECTIVES = ['FINANCIAL', 'CUSTOMER', 'PEOPLE', 'RISK_CONTROL'] as const;

// Mirrors CreatePerformanceGoalDto. perspective is validated as optional
// here regardless of the tenant's framework - GoalForm only renders (and
// requires) the field when the tenant is in Balanced Scorecard mode; the
// backend is the actual source of truth for whether it's required.
export const createGoalFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(1000).optional().or(z.literal('')),
  targetDate: z.string().optional().or(z.literal('')),
  perspective: z.enum(GOAL_PERSPECTIVES).optional().or(z.literal('')),
});

export type CreateGoalFormValues = z.infer<typeof createGoalFormSchema>;

// Mirrors UpdatePerformanceGoalDto (self-service edit — title/description/
// targetDate/status/progressPercent are all self-managed, no approval step).
export const updateGoalFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(1000).optional().or(z.literal('')),
  targetDate: z.string().optional().or(z.literal('')),
  status: z.enum(GOAL_STATUSES),
  progressPercent: z.string().min(1, 'Progress is required'),
  perspective: z.enum(GOAL_PERSPECTIVES).optional().or(z.literal('')),
});

export type UpdateGoalFormValues = z.infer<typeof updateGoalFormSchema>;

export const GOAL_STATUS_OPTIONS = GOAL_STATUSES;

const REVIEW_CYCLE_TYPES = ['STANDARD', 'PROBATION'] as const;

// Mirrors CreateReviewCycleDto.
export const reviewCycleFormSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  type: z.enum(REVIEW_CYCLE_TYPES),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
});

export type ReviewCycleFormValues = z.infer<typeof reviewCycleFormSchema>;

// Mirrors UpdateReviewCycleDto's name/startDate/endDate — status is edited
// separately via the inline status control already on the list page.
export const editReviewCycleFormSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
});

export type EditReviewCycleFormValues = z.infer<typeof editReviewCycleFormSchema>;

// Mirrors StartReviewDto (self-service) and StartReviewForEmployeeDto (HR).
export const startReviewFormSchema = z.object({
  cycleId: z.string().uuid('Select a review cycle'),
});

export type StartReviewFormValues = z.infer<typeof startReviewFormSchema>;

export const startReviewForEmployeeFormSchema = z.object({
  employeeId: z.string().uuid('Select an employee'),
  cycleId: z.string().uuid('Select a review cycle'),
});

export type StartReviewForEmployeeFormValues = z.infer<typeof startReviewForEmployeeFormSchema>;

// Mirrors SubmitSelfAssessmentDto.
export const assessmentFormSchema = z.object({
  rating: z.string().min(1, 'Rating is required'),
  comments: z.string().max(2000).optional().or(z.literal('')),
});

export type AssessmentFormValues = z.infer<typeof assessmentFormSchema>;

// Mirrors SubmitManagerAssessmentDto - same base shape as assessmentFormSchema
// plus trainingNeeds/developmentPlan, which selfAssessmentFormSchema has no
// equivalent for (an employee doesn't set their own training plan).
export const managerAssessmentFormSchema = z.object({
  rating: z.string().min(1, 'Rating is required'),
  comments: z.string().max(2000).optional().or(z.literal('')),
  trainingNeeds: z.string().max(2000).optional().or(z.literal('')),
  developmentPlan: z.string().max(2000).optional().or(z.literal('')),
});

export type ManagerAssessmentFormValues = z.infer<typeof managerAssessmentFormSchema>;

// Mirrors SubmitEmployeeResponseDto - the employee's one-shot right of
// response to a COMPLETED review (see PerformanceReviewService.
// submitResponseForSelf's doc comment).
export const employeeResponseFormSchema = z.object({
  response: z.string().min(1, 'Response is required').max(2000),
});

export type EmployeeResponseFormValues = z.infer<typeof employeeResponseFormSchema>;
