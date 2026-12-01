'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useSubmitEmployeeResponse } from './queries';
import { employeeResponseFormSchema, type EmployeeResponseFormValues } from './performance-form-schema';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';

/**
 * The employee's formal right of response, written only once (see
 * PerformanceReviewService.submitResponseForSelf) - distinct from the
 * self-assessment comments submitted *before* the manager ever rates.
 */
export function EmployeeResponseForm({ tenantId, reviewId }: { tenantId: string; reviewId: string }) {
  const submitResponse = useSubmitEmployeeResponse(tenantId, reviewId);

  const form = useForm<EmployeeResponseFormValues>({
    resolver: zodResolver(employeeResponseFormSchema),
    defaultValues: { response: '' },
  });

  async function onSubmit(values: EmployeeResponseFormValues) {
    try {
      await submitResponse.mutateAsync(values);
      toast.success('Response submitted');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to submit response'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField
          control={form.control}
          name="response"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Your response</FormLabel>
              <FormControl>
                <Textarea placeholder="Your formal response to this review" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Submitting…' : 'Submit response'}
        </Button>
      </form>
    </Form>
  );
}
