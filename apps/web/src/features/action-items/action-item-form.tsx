'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCreateActionItem, useUpdateActionItem } from './queries';
import { actionItemFormSchema, type ActionItemFormValues } from './action-item-form-schema';
import type { ActionItem } from './types';
import { ActionItemAssigneePicker } from './action-item-assignee-picker';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

function toFormValues(item?: ActionItem): ActionItemFormValues {
  if (!item) {
    return { title: '', description: '', assignedToEmployeeId: '', dueDate: '' };
  }
  return {
    title: item.title,
    description: item.description ?? '',
    assignedToEmployeeId: item.assignedToEmployeeId,
    dueDate: item.dueDate.slice(0, 10),
  };
}

export function ActionItemForm({
  tenantId,
  organizationId,
  item,
}: {
  tenantId: string;
  /** The organization to create for - ignored when editing, where item.organizationId is authoritative. */
  organizationId: string;
  item?: ActionItem;
}) {
  const router = useRouter();
  const isEditing = Boolean(item);
  const effectiveOrganizationId = item?.organizationId ?? organizationId;
  const createItem = useCreateActionItem(tenantId, effectiveOrganizationId);
  const updateItem = useUpdateActionItem(tenantId, item?.id ?? '');

  const form = useForm<ActionItemFormValues>({
    resolver: zodResolver(actionItemFormSchema),
    defaultValues: toFormValues(item),
  });

  async function onSubmit(values: ActionItemFormValues) {
    try {
      if (isEditing && item) {
        await updateItem.mutateAsync({
          title: values.title,
          description: values.description || undefined,
          assignedToEmployeeId: values.assignedToEmployeeId,
          dueDate: values.dueDate,
        });
        toast.success('Action item updated');
      } else {
        await createItem.mutateAsync({
          title: values.title,
          description: values.description || undefined,
          assignedToEmployeeId: values.assignedToEmployeeId,
          dueDate: values.dueDate,
        });
        toast.success('Action item created');
      }
      router.push(`/action-items?organizationId=${effectiveOrganizationId}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, isEditing ? 'Failed to update action item' : 'Failed to create action item'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Action item details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Renew office lease" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="assignedToEmployeeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assigned to</FormLabel>
                  <FormControl>
                    <ActionItemAssigneePicker
                      tenantId={tenantId}
                      organizationId={effectiveOrganizationId}
                      value={field.value}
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
                  <FormLabel>Due date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Description (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Lease expires end of month - confirm renewal terms with the landlord."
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
          {form.formState.isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Create action item'}
        </Button>
      </form>
    </Form>
  );
}
