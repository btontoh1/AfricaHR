'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCreateCorrespondence, useUpdateCorrespondence } from './queries';
import { correspondenceFormSchema, type CorrespondenceFormValues } from './management-reporting-form-schema';
import type { Correspondence } from './types';
import { OwnerPicker } from './owner-picker';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function toFormValues(record?: Correspondence): CorrespondenceFormValues {
  if (!record) {
    return {
      direction: 'OUTBOUND',
      counterpart: '',
      subject: '',
      correspondenceDate: '',
      summary: '',
      ownerEmployeeId: '',
      status: 'OPEN',
    };
  }
  return {
    direction: record.direction,
    counterpart: record.counterpart,
    subject: record.subject,
    correspondenceDate: record.correspondenceDate.slice(0, 10),
    summary: record.summary ?? '',
    ownerEmployeeId: record.ownerEmployeeId ?? '',
    status: record.status,
  };
}

export function CorrespondenceForm({
  tenantId,
  organizationId,
  record,
}: {
  tenantId: string;
  /** The organization to create for - ignored when editing, where record.organizationId is authoritative. */
  organizationId: string;
  record?: Correspondence;
}) {
  const router = useRouter();
  const isEditing = Boolean(record);
  const effectiveOrganizationId = record?.organizationId ?? organizationId;
  const createRecord = useCreateCorrespondence(tenantId, effectiveOrganizationId);
  const updateRecord = useUpdateCorrespondence(tenantId, record?.id ?? '');

  const form = useForm<CorrespondenceFormValues>({
    resolver: zodResolver(correspondenceFormSchema),
    defaultValues: toFormValues(record),
  });

  async function onSubmit(values: CorrespondenceFormValues) {
    try {
      if (isEditing && record) {
        await updateRecord.mutateAsync({
          direction: values.direction,
          counterpart: values.counterpart,
          subject: values.subject,
          correspondenceDate: values.correspondenceDate,
          summary: values.summary || undefined,
          ownerEmployeeId: values.ownerEmployeeId || null,
          status: values.status,
        });
        toast.success('Correspondence updated');
      } else {
        await createRecord.mutateAsync({
          direction: values.direction,
          counterpart: values.counterpart,
          subject: values.subject,
          correspondenceDate: values.correspondenceDate,
          summary: values.summary || undefined,
          ownerEmployeeId: values.ownerEmployeeId || undefined,
        });
        toast.success('Correspondence logged');
      }
      router.push(`/management-reporting/correspondence?organizationId=${effectiveOrganizationId}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, isEditing ? 'Failed to update correspondence' : 'Failed to log correspondence'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Correspondence details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="direction"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Direction</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="INBOUND">Inbound</SelectItem>
                      <SelectItem value="OUTBOUND">Outbound</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="correspondenceDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="counterpart"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Counterpart</FormLabel>
                  <FormControl>
                    <Input placeholder="Accra City Hotel" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input placeholder="Conference room booking" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="ownerEmployeeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Owner (optional)</FormLabel>
                  <FormControl>
                    <OwnerPicker
                      tenantId={tenantId}
                      organizationId={effectiveOrganizationId}
                      value={field.value ?? ''}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {isEditing && (
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="OPEN">Open</SelectItem>
                        <SelectItem value="CLOSED">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="summary"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Summary (optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="What was discussed or agreed" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Log correspondence'}
        </Button>
      </form>
    </Form>
  );
}
