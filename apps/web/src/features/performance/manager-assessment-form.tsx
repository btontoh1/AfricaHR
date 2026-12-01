'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useSubmitManagerAssessment } from './queries';
import { managerAssessmentFormSchema, type ManagerAssessmentFormValues } from './performance-form-schema';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export function ManagerAssessmentForm({ tenantId, reviewId }: { tenantId: string; reviewId: string }) {
  const submitAssessment = useSubmitManagerAssessment(tenantId, reviewId);

  const form = useForm<ManagerAssessmentFormValues>({
    resolver: zodResolver(managerAssessmentFormSchema),
    defaultValues: { rating: '', comments: '', trainingNeeds: '', developmentPlan: '' },
  });

  async function onSubmit(values: ManagerAssessmentFormValues) {
    try {
      await submitAssessment.mutateAsync({
        managerRating: Number(values.rating),
        managerComments: values.comments ? values.comments : undefined,
        trainingNeeds: values.trainingNeeds ? values.trainingNeeds : undefined,
        developmentPlan: values.developmentPlan ? values.developmentPlan : undefined,
      });
      toast.success('Manager assessment submitted');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to submit manager assessment'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <FormField
            control={form.control}
            name="rating"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Manager rating (1-5)</FormLabel>
                <FormControl>
                  <Input type="number" min={1} max={5} className="w-24" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="comments"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>Comments</FormLabel>
                <FormControl>
                  <Input placeholder="Optional" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="trainingNeeds"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Training needs (optional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Areas to develop" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="developmentPlan"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Development plan (optional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Courses, stretch assignments, etc." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Submitting…' : 'Complete review'}
        </Button>
      </form>
    </Form>
  );
}
