'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCreateMeetingMinutes, useUpdateMeetingMinutes } from './queries';
import { meetingMinutesFormSchema, type MeetingMinutesFormValues } from './management-reporting-form-schema';
import type { MeetingMinutes } from './types';
import { getApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

function toFormValues(meeting?: MeetingMinutes): MeetingMinutesFormValues {
  if (!meeting) {
    return { title: '', meetingDate: '', attendees: '', notes: '' };
  }
  return {
    title: meeting.title,
    meetingDate: meeting.meetingDate.slice(0, 10),
    attendees: meeting.attendees ?? '',
    notes: meeting.notes ?? '',
  };
}

export function MeetingMinutesForm({
  tenantId,
  organizationId,
  meeting,
}: {
  tenantId: string;
  /** The organization to create for - ignored when editing, where meeting.organizationId is authoritative. */
  organizationId: string;
  meeting?: MeetingMinutes;
}) {
  const router = useRouter();
  const isEditing = Boolean(meeting);
  const effectiveOrganizationId = meeting?.organizationId ?? organizationId;
  const createMeeting = useCreateMeetingMinutes(tenantId, effectiveOrganizationId);
  const updateMeeting = useUpdateMeetingMinutes(tenantId, meeting?.id ?? '');

  const form = useForm<MeetingMinutesFormValues>({
    resolver: zodResolver(meetingMinutesFormSchema),
    defaultValues: toFormValues(meeting),
  });

  async function onSubmit(values: MeetingMinutesFormValues) {
    try {
      if (isEditing && meeting) {
        await updateMeeting.mutateAsync({
          title: values.title,
          meetingDate: values.meetingDate,
          attendees: values.attendees || undefined,
          notes: values.notes || undefined,
        });
        toast.success('Meeting minutes updated');
        router.push(`/management-reporting/meeting-minutes/${meeting.id}`);
      } else {
        const created = await createMeeting.mutateAsync({
          title: values.title,
          meetingDate: values.meetingDate,
          attendees: values.attendees || undefined,
          notes: values.notes || undefined,
        });
        toast.success('Meeting minutes created');
        router.push(`/management-reporting/meeting-minutes/${created.id}`);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, isEditing ? 'Failed to update meeting minutes' : 'Failed to create meeting minutes'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Meeting details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Weekly ops review" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="meetingDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Meeting date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="attendees"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Attendees (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Jane Doe, John Smith" {...field} />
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
                    <Textarea placeholder="What was discussed" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Create meeting minutes'}
        </Button>
      </form>
    </Form>
  );
}
