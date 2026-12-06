'use client';

import { useRouter } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { useCreateDelegationOfAuthority, useUpdateDelegationOfAuthority } from './queries';
import {
  delegationOfAuthorityFormSchema,
  type DelegationOfAuthorityFormValues,
} from './delegation-of-authority-form-schema';
import type { DelegationOfAuthority } from './types';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

const AUTHORITY_LEVEL_LABELS: Record<string, string> = {
  NONE: 'Cannot approve - needs escalation',
  UP_TO_LIMIT: 'Can approve up to a limit',
  UNLIMITED: 'Can approve without a limit',
};

function toFormValues(delegation?: DelegationOfAuthority): DelegationOfAuthorityFormValues {
  if (!delegation) {
    return {
      organizationId: '',
      roleName: '',
      notes: '',
      limits: [{ decisionType: '', authorityLevel: 'UP_TO_LIMIT', limitAmount: '', currency: '', notes: '' }],
    };
  }
  return {
    organizationId: delegation.organizationId,
    roleName: delegation.roleName,
    notes: delegation.notes ?? '',
    limits: delegation.limits.map((limit) => ({
      decisionType: limit.decisionType,
      authorityLevel: limit.authorityLevel,
      limitAmount: limit.limitAmount != null ? String(limit.limitAmount) : '',
      currency: limit.currency ?? '',
      notes: limit.notes ?? '',
    })),
  };
}

export function DelegationOfAuthorityForm({
  tenantId,
  delegation,
  defaultOrganizationId,
}: {
  tenantId: string;
  delegation?: DelegationOfAuthority;
  defaultOrganizationId?: string;
}) {
  const router = useRouter();
  const isEditing = Boolean(delegation);
  const createDelegation = useCreateDelegationOfAuthority(tenantId);
  const updateDelegation = useUpdateDelegationOfAuthority(tenantId, delegation?.id ?? '');

  const form = useForm<DelegationOfAuthorityFormValues>({
    resolver: zodResolver(delegationOfAuthorityFormSchema),
    defaultValues: {
      ...toFormValues(delegation),
      organizationId: delegation?.organizationId ?? defaultOrganizationId ?? '',
    },
  });

  const limitFields = useFieldArray({ control: form.control, name: 'limits' });
  const watchedLimits = form.watch('limits');

  async function onSubmit(values: DelegationOfAuthorityFormValues) {
    const limits = values.limits.map((limit) => ({
      decisionType: limit.decisionType,
      authorityLevel: limit.authorityLevel,
      limitAmount: limit.authorityLevel === 'UP_TO_LIMIT' ? Number(limit.limitAmount) : undefined,
      currency: limit.authorityLevel === 'UP_TO_LIMIT' ? limit.currency : undefined,
      notes: limit.notes || undefined,
    }));

    try {
      if (isEditing && delegation) {
        await updateDelegation.mutateAsync({
          roleName: values.roleName,
          notes: values.notes || undefined,
          limits,
        });
        toast.success('Delegation of authority updated');
        router.push(`/organizations/delegations-of-authority?organizationId=${delegation.organizationId}`);
      } else {
        await createDelegation.mutateAsync({
          organizationId: values.organizationId,
          roleName: values.roleName,
          notes: values.notes || undefined,
          limits,
        });
        toast.success('Delegation of authority created');
        router.push(`/organizations/delegations-of-authority?organizationId=${values.organizationId}`);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, isEditing ? 'Failed to update delegation' : 'Failed to create delegation'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Role details</CardTitle>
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
                      onChange={field.onChange}
                      disabled={isEditing}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="roleName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <FormControl>
                    <Input placeholder="Director" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Discount approvals above the limit need the Director's written sign-off."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Decision types</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-xs text-muted-foreground">
              Decision type is free text you choose - except one: entering it as exactly{' '}
              <span className="font-mono">Journal entry approval</span> lets this role approve manual
              journal entries in Finance, up to the limit below.
            </p>
            {limitFields.fields.map((field, index) => {
              const authorityLevel = watchedLimits[index]?.authorityLevel;
              return (
                <div key={field.id} className="space-y-3 rounded-md border border-border p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <FormField
                      control={form.control}
                      name={`limits.${index}.decisionType`}
                      render={({ field: decisionTypeField }) => (
                        <FormItem>
                          <FormLabel>Decision type</FormLabel>
                          <FormControl>
                            <Input placeholder="Expenditure approval" {...decisionTypeField} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`limits.${index}.authorityLevel`}
                      render={({ field: levelField }) => (
                        <FormItem>
                          <FormLabel>Authority level</FormLabel>
                          <Select onValueChange={levelField.onChange} value={levelField.value}>
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Object.entries(AUTHORITY_LEVEL_LABELS).map(([value, label]) => (
                                <SelectItem key={value} value={value}>
                                  {label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => limitFields.remove(index)}
                      disabled={limitFields.fields.length === 1}
                      aria-label="Remove decision type"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  {authorityLevel === 'UP_TO_LIMIT' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name={`limits.${index}.limitAmount`}
                        render={({ field: amountField }) => (
                          <FormItem>
                            <FormLabel>Limit amount</FormLabel>
                            <FormControl>
                              <Input type="number" min={0} step="0.01" {...amountField} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`limits.${index}.currency`}
                        render={({ field: currencyField }) => (
                          <FormItem>
                            <FormLabel>Currency</FormLabel>
                            <FormControl>
                              <Input placeholder="GHS" maxLength={3} {...currencyField} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
                  <FormField
                    control={form.control}
                    name={`limits.${index}.notes`}
                    render={({ field: notesField }) => (
                      <FormItem>
                        <FormLabel>Notes (optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Needs Director sign-off above the limit" {...notesField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                limitFields.append({ decisionType: '', authorityLevel: 'UP_TO_LIMIT', limitAmount: '', currency: '', notes: '' })
              }
            >
              <Plus className="size-4" />
              Add decision type
            </Button>
          </CardContent>
        </Card>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Create delegation'}
        </Button>
      </form>
    </Form>
  );
}
