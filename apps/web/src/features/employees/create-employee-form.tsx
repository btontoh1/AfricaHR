'use client';

import { useRouter } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useSession } from '@/app/(app)/session-provider';
import { useMyTenant } from '@/features/settings/queries';
import { useCreateEmployee } from './queries';
import {
  employeeFormSchema,
  COMPENSATION_TYPE_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  GENDER_OPTIONS,
  PAY_FREQUENCY_OPTIONS,
  type EmployeeFormValues,
} from './employee-form-schema';
import { getApiErrorMessage } from '@/lib/api-error';
import { AFRICAN_COUNTRIES, AFRICAN_CURRENCIES } from '@/lib/african-countries';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { OrganizationUnitPicker } from '@/features/organizations/organization-unit-picker';
import { EmployeePicker } from './employee-picker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function toOptional(value: string | undefined): string | undefined {
  return value ? value : undefined;
}

export function CreateEmployeeForm() {
  const router = useRouter();
  const session = useSession();
  const tenantId = session.tenantId as string;
  const createEmployee = useCreateEmployee(tenantId);
  // Payslip delivery via SMS/WhatsApp is reserved for tenants with the
  // LOW_TECH_WORKFORCE add-on - everyone else already gets payslips through
  // the portal/email, so the extra fields would just be clutter.
  const { data: tenant } = useMyTenant({ enabled: Boolean(tenantId) });
  const hasLowTechWorkforceAddOn = Boolean(tenant?.enabledAddOns.includes('LOW_TECH_WORKFORCE'));
  // An org admin only ever creates employees within their own organization
  // - the picker below is locked to it rather than offered as a tenant-wide
  // dropdown (the backend enforces this regardless; this just keeps the
  // form from offering a choice that would 403).
  const isOrgAdmin = session.role === 'ORG_ADMIN';

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      organizationId: isOrgAdmin ? (session.organizationId ?? '') : '',
      organizationUnitId: '',
      managerId: '',
      employeeNumber: '',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: '',
      nationality: '',
      phone: '',
      personalEmail: '',
      parents: [],
      children: [],
      jobTitle: '',
      employmentType: 'FULL_TIME',
      hireDate: '',
      compensationType: 'SALARY',
      hourlyRate: '',
      baseSalary: '',
      payFrequency: '',
      currency: '',
      annualRentPaid: '',
      countryCode: '',
      payslipSmsEnabled: false,
      payslipWhatsappEnabled: false,
    },
  });

  const parentFields = useFieldArray({ control: form.control, name: 'parents' });
  const childFields = useFieldArray({ control: form.control, name: 'children' });
  const compensationType = form.watch('compensationType');
  const isNigeria = form.watch('countryCode') === 'NG';

  async function onSubmit(values: EmployeeFormValues) {
    try {
      const employee = await createEmployee.mutateAsync({
        organizationId: values.organizationId,
        organizationUnitId: toOptional(values.organizationUnitId),
        managerId: toOptional(values.managerId),
        employeeNumber: toOptional(values.employeeNumber),
        firstName: values.firstName,
        lastName: values.lastName,
        dateOfBirth: toOptional(values.dateOfBirth),
        gender: toOptional(values.gender),
        nationality: toOptional(values.nationality),
        phone: toOptional(values.phone),
        personalEmail: toOptional(values.personalEmail),
        familyMembers: [
          ...values.parents.map((parent) => ({
            relationship: 'PARENT' as const,
            name: parent.name,
            dateOfBirth: toOptional(parent.dateOfBirth),
          })),
          ...values.children.map((child) => ({
            relationship: 'CHILD' as const,
            name: child.name,
            dateOfBirth: toOptional(child.dateOfBirth),
          })),
        ],
        jobTitle: values.jobTitle,
        employmentType: values.employmentType,
        hireDate: values.hireDate,
        compensationType: values.compensationType,
        hourlyRate: values.compensationType === 'HOURLY' && values.hourlyRate ? Number(values.hourlyRate) : undefined,
        baseSalary: values.compensationType === 'SALARY' && values.baseSalary ? Number(values.baseSalary) : undefined,
        payFrequency: toOptional(values.payFrequency),
        currency: toOptional(values.currency),
        annualRentPaid: values.countryCode === 'NG' && values.annualRentPaid ? Number(values.annualRentPaid) : undefined,
        countryCode: values.countryCode,
        payslipSmsEnabled: values.payslipSmsEnabled,
        payslipWhatsappEnabled: values.payslipWhatsappEnabled,
      });
      toast.success('Employee created');
      router.push(`/employees/${employee.id}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to create employee'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Organization</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="organizationId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization</FormLabel>
                  <FormControl>
                    <OrganizationPicker
                      tenantId={tenantId}
                      value={field.value}
                      onChange={(value) => {
                        field.onChange(value);
                        form.setValue('organizationUnitId', '');
                      }}
                      disabled={isOrgAdmin}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="organizationUnitId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization unit (optional)</FormLabel>
                  <FormControl>
                    <OrganizationUnitPicker
                      tenantId={tenantId}
                      organizationId={form.watch('organizationId')}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="managerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reporting manager (optional)</FormLabel>
                  <FormControl>
                    <EmployeePicker
                      tenantId={tenantId}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      allowClear
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="employeeNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employee number (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Auto-generated if omitted, e.g. EMP-0001" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dateOfBirth"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date of birth (optional)</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender (optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {GENDER_OPTIONS.map((gender) => (
                        <SelectItem key={gender} value={gender}>
                          {gender.replace(/_/g, ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nationality"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nationality (optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select nationality" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {AFRICAN_COUNTRIES.map((country) => (
                        <SelectItem key={country.code} value={country.nationality}>
                          {country.nationality} ({country.name})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. +233241234567" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {hasLowTechWorkforceAddOn && (
              <div className="space-y-2">
                <FormField
                  control={form.control}
                  name="payslipSmsEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center gap-2 pb-2">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="!mt-0">Send payslip via SMS</FormLabel>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="payslipWhatsappEnabled"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center gap-2 pb-2">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                      <FormLabel className="!mt-0">Send payslip via WhatsApp</FormLabel>
                    </FormItem>
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  Requires a phone number in international format (e.g. +233241234567).
                </p>
              </div>
            )}
            <FormField
              control={form.control}
              name="personalEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Personal email (optional)</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Parents and children (optional)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <FormLabel>Parents</FormLabel>
              {parentFields.fields.map((field, index) => (
                <div key={field.id} className="flex flex-wrap items-end gap-2">
                  <FormField
                    control={form.control}
                    name={`parents.${index}.name`}
                    render={({ field: nameField }) => (
                      <FormItem>
                        <FormControl>
                          <Input placeholder="Name" className="w-48" {...nameField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`parents.${index}.dateOfBirth`}
                    render={({ field: dobField }) => (
                      <FormItem>
                        <FormControl>
                          <Input type="date" className="w-40" {...dobField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => parentFields.remove(index)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => parentFields.append({ name: '', dateOfBirth: '' })}
              >
                Add parent
              </Button>
            </div>

            <div className="space-y-2">
              <FormLabel>Children</FormLabel>
              {childFields.fields.map((field, index) => (
                <div key={field.id} className="flex flex-wrap items-end gap-2">
                  <FormField
                    control={form.control}
                    name={`children.${index}.name`}
                    render={({ field: nameField }) => (
                      <FormItem>
                        <FormControl>
                          <Input placeholder="Name" className="w-48" {...nameField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`children.${index}.dateOfBirth`}
                    render={({ field: dobField }) => (
                      <FormItem>
                        <FormControl>
                          <Input type="date" className="w-40" {...dobField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => childFields.remove(index)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => childFields.append({ name: '', dateOfBirth: '' })}
              >
                Add child
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employment details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="jobTitle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Job title</FormLabel>
                  <FormControl>
                    <Input placeholder="Software Engineer" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="employmentType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employment type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EMPLOYMENT_TYPE_OPTIONS.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type.replace('_', ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="hireDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hire date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="countryCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Country code</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {AFRICAN_COUNTRIES.map((country) => (
                        <SelectItem key={country.code} value={country.code}>
                          {country.name} ({country.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Compensation (optional)</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="compensationType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Compensation type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COMPENSATION_TYPE_OPTIONS.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type === 'HOURLY' ? 'Hourly' : 'Salary'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {compensationType === 'HOURLY' ? (
              <FormField
                control={form.control}
                name="hourlyRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hourly rate</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <FormField
                control={form.control}
                name="baseSalary"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Base salary</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="payFrequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pay frequency</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PAY_FREQUENCY_OPTIONS.map((frequency) => (
                        <SelectItem key={frequency} value={frequency}>
                          {frequency.replace(/_/g, ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {AFRICAN_CURRENCIES.map((currency) => (
                        <SelectItem key={currency.code} value={currency.code}>
                          {currency.name} ({currency.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="annualRentPaid"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Annual rent paid (Nigeria only)</FormLabel>
                  <FormControl>
                    <Input type="number" min={0} step="0.01" disabled={!isNigeria} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Creating…' : 'Create employee'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
