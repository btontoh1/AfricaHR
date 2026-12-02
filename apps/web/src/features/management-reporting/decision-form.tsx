'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useAddDecision } from './queries';
import { decisionFormSchema, type DecisionFormValues } from './management-reporting-form-schema';
import { OwnerPicker } from './owner-picker';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export function DecisionForm({
  tenantId,
  organizationId,
  meetingMinutesId,
}: {
  tenantId: string;
  organizationId: string;
  meetingMinutesId: string;
}) {
  const addDecision = useAddDecision(tenantId, meetingMinutesId);

  const form = useForm<DecisionFormValues>({
    resolver: zodResolver(decisionFormSchema),
    defaultValues: { decisionText: '', ownerEmployeeId: '', dueDate: '' },
  });

  async function onSubmit(values: DecisionFormValues) {
    try {
      await addDecision.mutateAsync({
        decisionText: values.decisionText,
        ownerEmployeeId: values.ownerEmployeeId || undefined,
        dueDate: values.dueDate || undefined,
      });
      toast.success('Decision added');
      form.reset({ decisionText: '', ownerEmployeeId: '', dueDate: '' });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to add decision'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField
          control={form.control}
          name="decisionText"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Decision</FormLabel>
              <FormControl>
                <Textarea placeholder="Approve the new vendor contract" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="ownerEmployeeId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Owner (optional)</FormLabel>
                <FormControl>
                  <OwnerPicker
                    tenantId={tenantId}
                    organizationId={organizationId}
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
            name="dueDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Due date (optional)</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Adding…' : 'Add decision'}
        </Button>
      </form>
    </Form>
  );
}
