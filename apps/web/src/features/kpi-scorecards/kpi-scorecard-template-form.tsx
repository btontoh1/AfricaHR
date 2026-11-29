'use client';

import { useRouter } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { useCreateKpiScorecardTemplate, useUpdateKpiScorecardTemplate } from './queries';
import {
  kpiScorecardTemplateFormSchema,
  previewWeightTotal,
  type KpiScorecardTemplateFormValues,
} from './kpi-scorecard-template-form-schema';
import type { KpiScorecardTemplate } from './types';
import { OrganizationPicker } from '@/features/organizations/organization-picker';
import { getApiErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

function toFormValues(template?: KpiScorecardTemplate): KpiScorecardTemplateFormValues {
  if (!template) {
    return {
      organizationId: '',
      name: '',
      description: '',
      authorityNotes: '',
      lines: [
        {
          name: '',
          measurementMethod: '',
          targetDescription: '',
          weight: '',
          evidenceRequired: true,
          attributableToStaffByDefault: true,
        },
      ],
    };
  }
  return {
    organizationId: template.organizationId,
    name: template.name,
    description: template.description ?? '',
    authorityNotes: template.authorityNotes ?? '',
    lines: template.lines.map((line) => ({
      name: line.name,
      measurementMethod: line.measurementMethod,
      targetDescription: line.targetDescription,
      weight: String(line.weight),
      evidenceRequired: line.evidenceRequired,
      attributableToStaffByDefault: line.attributableToStaffByDefault ?? true,
    })),
  };
}

export function KpiScorecardTemplateForm({
  tenantId,
  template,
  defaultOrganizationId,
}: {
  tenantId: string;
  template?: KpiScorecardTemplate;
  defaultOrganizationId?: string;
}) {
  const router = useRouter();
  const isEditing = Boolean(template);
  const createTemplate = useCreateKpiScorecardTemplate(tenantId);
  const updateTemplate = useUpdateKpiScorecardTemplate(tenantId, template?.id ?? '');

  const form = useForm<KpiScorecardTemplateFormValues>({
    resolver: zodResolver(kpiScorecardTemplateFormSchema),
    defaultValues: {
      ...toFormValues(template),
      organizationId: template?.organizationId ?? defaultOrganizationId ?? '',
    },
  });

  const lineFields = useFieldArray({ control: form.control, name: 'lines' });
  const watchedLines = form.watch('lines');
  const weightTotal = previewWeightTotal(watchedLines);
  const isWeightValid = Math.abs(weightTotal - 100) < 0.01;

  async function onSubmit(values: KpiScorecardTemplateFormValues) {
    const lines = values.lines.map((line) => ({
      name: line.name,
      measurementMethod: line.measurementMethod,
      targetDescription: line.targetDescription,
      weight: Number(line.weight),
      evidenceRequired: line.evidenceRequired,
      attributableToStaffByDefault: line.attributableToStaffByDefault,
    }));

    try {
      if (isEditing && template) {
        await updateTemplate.mutateAsync({
          name: values.name,
          description: values.description || undefined,
          authorityNotes: values.authorityNotes || undefined,
          lines,
        });
        toast.success('Scorecard template updated');
        router.push(`/performance/kpi-scorecards?organizationId=${template.organizationId}`);
      } else {
        await createTemplate.mutateAsync({
          organizationId: values.organizationId,
          name: values.name,
          description: values.description || undefined,
          authorityNotes: values.authorityNotes || undefined,
          lines,
        });
        toast.success('Scorecard template created');
        router.push(`/performance/kpi-scorecards?organizationId=${values.organizationId}`);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, isEditing ? 'Failed to update template' : 'Failed to create template'));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Scorecard details</CardTitle>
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
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Sales Officer" {...field} />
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
                    <Textarea placeholder="What this scorecard covers" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="authorityNotes"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Authority &amp; ownership notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Can approve expenses up to GHS 500. Discounts and payment plans need Director sign-off. Collections target is shared with Accounts."
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    What this role can approve on its own, what needs sign-off, and which KPI lines are shared with
                    another role - shown to reviewers alongside results, never enforced as a blocking rule.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>KPI lines</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {lineFields.fields.map((field, index) => (
              <div key={field.id} className="space-y-2 rounded-md border border-border p-4">
                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_100px_auto] sm:items-end">
                  <FormField
                    control={form.control}
                    name={`lines.${index}.name`}
                    render={({ field: nameField }) => (
                      <FormItem>
                        <FormLabel>KPI name</FormLabel>
                        <FormControl>
                          <Input placeholder="Sales target achievement" {...nameField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`lines.${index}.measurementMethod`}
                    render={({ field: methodField }) => (
                      <FormItem>
                        <FormLabel>Measurement method</FormLabel>
                        <FormControl>
                          <Input placeholder="Actual booking value ÷ assigned target" {...methodField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`lines.${index}.weight`}
                    render={({ field: weightField }) => (
                      <FormItem>
                        <FormLabel>Weight %</FormLabel>
                        <FormControl>
                          <Input type="number" min={0} max={100} step="0.01" {...weightField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => lineFields.remove(index)}
                    disabled={lineFields.fields.length === 1}
                    aria-label="Remove KPI line"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <FormField
                  control={form.control}
                  name={`lines.${index}.targetDescription`}
                  render={({ field: targetField }) => (
                    <FormItem>
                      <FormLabel>Target</FormLabel>
                      <FormControl>
                        <Input placeholder="At least 100%" {...targetField} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex flex-wrap gap-6 pt-2">
                  <FormField
                    control={form.control}
                    name={`lines.${index}.evidenceRequired`}
                    render={({ field: evidenceField }) => (
                      <FormItem className="flex items-center gap-2">
                        <FormControl>
                          <Switch checked={evidenceField.value} onCheckedChange={evidenceField.onChange} />
                        </FormControl>
                        <FormLabel className="font-normal">Evidence required</FormLabel>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`lines.${index}.attributableToStaffByDefault`}
                    render={({ field: attributableField }) => (
                      <FormItem className="flex items-center gap-2">
                        <FormControl>
                          <Switch
                            checked={attributableField.value}
                            onCheckedChange={attributableField.onChange}
                          />
                        </FormControl>
                        <FormLabel className="font-normal">Counts toward score by default</FormLabel>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                lineFields.append({
                  name: '',
                  measurementMethod: '',
                  targetDescription: '',
                  weight: '',
                  evidenceRequired: true,
                  attributableToStaffByDefault: true,
                })
              }
            >
              <Plus className="size-4" />
              Add KPI line
            </Button>

            <div className="ml-auto max-w-xs border-t border-border pt-4 text-sm">
              <div className="flex justify-between font-medium">
                <span>Total weight</span>
                <span className={cn(isWeightValid ? 'text-green-600' : 'text-destructive')}>
                  {weightTotal.toFixed(2)}%
                </span>
              </div>
              {!isWeightValid && (
                <p className="mt-1 text-xs text-destructive">KPI line weights must sum to exactly 100%.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Create template'}
        </Button>
      </form>
    </Form>
  );
}
