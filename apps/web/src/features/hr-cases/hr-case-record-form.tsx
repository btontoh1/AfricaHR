'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCreateHrCaseRecord, useUpdateHrCaseRecord } from './queries';
import { hrCaseRecordFormSchema, type HrCaseRecordFormValues } from './hr-case-record-form-schema';
import type { HrCaseRecord } from './types';
import { EmployeePicker } from '@/features/employees/employee-picker';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

function toFormValues(record?: HrCaseRecord): HrCaseRecordFormValues {
  if (!record) {
    return { employeeId: '', category: '', summary: '', details: '' };
  }
  return {
    employeeId: record.employeeId,
    category: record.category,
    summary: record.summary,
    details: record.details ?? '',
  };
}

export function HrCaseRecordForm({ tenantId, record }: { tenantId: string; record?: HrCaseRecord }) {
  const router = useRouter();
  const isEditing = Boolean(record);
  const createRecord = useCreateHrCaseRecord(tenantId);
  const updateRecord = useUpdateHrCaseRecord(tenantId, record?.id ?? '');

  const form = useForm<HrCaseRecordFormValues>({
    resolver: zodResolver(hrCaseRecordFormSchema),
    defaultValues: toFormValues(record),
  });

  async function onSubmit(values: HrCaseRecordFormValues) {
    try {
      if (isEditing && record) {
        await updateRecord.mutateAsync({
          category: values.category,
          summary: values.summary,
          details: values.details || undefined,
        });
        toast.success('Case record updated');
        router.push(`/hr-case-records/${record.id}/edit`);
      } else {
        const created = await createRecord.mutateAsync({
          employeeId: values.employeeId,
          category: values.category,
          summary: values.summary,
          details: values.details || undefined,
        });
        toast.success('Case record created');
        router.push(`/hr-case-records/${created.id}/edit`);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, isEditing ? 'Failed to update case record' : 'Failed to create case record'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Case details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="employeeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employee</FormLabel>
                  <FormControl>
                    <EmployeePicker tenantId={tenantId} value={field.value} onChange={field.onChange} disabled={isEditing} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <Input placeholder="Grievance" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="summary"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Summary</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Workplace conduct complaint raised by a colleague." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="details"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Details (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={8}
                      placeholder="Full account of the incident, witnesses, and next steps."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Create case record'}
        </Button>
      </form>
    </Form>
  );
}
