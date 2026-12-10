import { z } from 'zod';
import { newPasswordSchema } from '@/lib/password-schema';

// Excludes PLATFORM_ADMIN — only a platform admin can grant PLATFORM_ADMIN
// (the backend 400s a tenant-scoped actor attempting it either at creation
// or role-change time), so it's never offered here.
//
// Also excludes ORG_ADMIN - the inline "change role" dropdown in
// team-members-list.tsx has nowhere to collect the organizationId ORG_ADMIN
// requires, so that role change only happens through CreateUserForm below
// (new account) for now. RoleControl renders an existing ORG_ADMIN as a
// fixed label instead, same treatment as PLATFORM_ADMIN.
const ASSIGNABLE_ROLES = [
  'TENANT_ADMIN',
  'HR_MANAGER',
  'PAYROLL_MANAGER',
  'PAYROLL_OFFICER',
  'EMPLOYEE',
  // Read-only, Finance-only - for an external bookkeeper/accountant. No
  // organizationId needed (tenant-wide, like TENANT_ADMIN's own finance
  // access), so it belongs here rather than alongside ORG_ADMIN below.
  'ACCOUNTANT',
  // Write access to Finance/AP/Invoicing, tenant-wide - for someone who
  // actively manages the books across every organization, not just one.
  // Same no-organizationId reasoning as ACCOUNTANT above.
  'FINANCE_MANAGER',
  // A shared physical clock-in device account, not a person - holds only
  // ATTENDANCE_KIOSK_CLOCK. No organizationId needed (tenant-wide, like
  // ACCOUNTANT above), so it belongs here too.
  'KIOSK',
] as const;

// CreateUserForm's role picker, unlike the inline one above, also offers
// ORG_ADMIN - it already has a form to collect organizationId alongside it.
const CREATE_ROLES = [...ASSIGNABLE_ROLES, 'ORG_ADMIN'] as const;

// Plain-language summary of what each role can actually do, shown right in
// the role picker (see create-user-form.tsx / team-members-list.tsx) so a
// non-technical admin can tell at a glance, without needing this explained
// separately. Keep in sync with ROLE_PERMISSIONS in system-role.ts
// (platform-auth) - this is deliberately a human-readable gloss of that
// permission list, not a generated one, since "what this role is for" reads
// better in prose than as a list of permission keys.
export const ROLE_DESCRIPTIONS: Record<(typeof CREATE_ROLES)[number], string> = {
  TENANT_ADMIN: 'Full control over this company and every organization in it',
  HR_MANAGER: 'Manages employees, leave, performance, and recruitment',
  PAYROLL_MANAGER: 'Prepares, approves, and releases payroll',
  PAYROLL_OFFICER: 'Prepares payroll, but cannot approve or release payment',
  EMPLOYEE: 'Self-service only - own profile, leave, payslips',
  ACCOUNTANT: 'Read-only view of Finance reports, across all organizations',
  FINANCE_MANAGER: 'Manages Finance, Accounts Payable, and Invoicing, across all organizations',
  KIOSK: 'A shared clock-in device, not a person - clocks employees in/out only',
  ORG_ADMIN: 'Full control, but only within the one organization chosen below',
};

// Mirrors CreateUserDto (libs/iam/feature/src/lib/dto/create-user.dto.ts).
export const createUserFormSchema = z
  .object({
    email: z.string().email('Enter a valid email'),
    password: newPasswordSchema,
    firstName: z.string().min(1, 'First name is required').max(100),
    lastName: z.string().min(1, 'Last name is required').max(100),
    role: z.enum(CREATE_ROLES),
    organizationId: z.string().optional(),
  })
  .refine((values) => values.role !== 'ORG_ADMIN' || Boolean(values.organizationId), {
    message: 'Choose which organization this admin manages',
    path: ['organizationId'],
  });

export type CreateUserFormValues = z.infer<typeof createUserFormSchema>;

export const ASSIGNABLE_ROLE_OPTIONS = ASSIGNABLE_ROLES;
export const CREATE_ROLE_OPTIONS = CREATE_ROLES;

// Mirrors UpdateUserProfileDto (libs/iam/feature/src/lib/dto/update-user-profile.dto.ts).
export const updateUserProfileFormSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Enter a valid email'),
});

export type UpdateUserProfileFormValues = z.infer<typeof updateUserProfileFormSchema>;

// Mirrors AdminResetPasswordDto.
export const resetUserPasswordFormSchema = z.object({
  newPassword: newPasswordSchema,
});

export type ResetUserPasswordFormValues = z.infer<typeof resetUserPasswordFormSchema>;
