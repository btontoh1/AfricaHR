'use client';

import { useEmployees } from '@/features/employees/queries';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const NONE_VALUE = '__none__';

/**
 * EmployeePicker filtered to one organization and always clearable - a
 * decision or correspondence owner must belong to the record's own company
 * (same constraint as ActionItemAssigneePicker), but unlike an action
 * item's assignee, the owner here is always optional.
 */
export function OwnerPicker({
  tenantId,
  organizationId,
  value,
  onChange,
  disabled,
}: {
  tenantId: string;
  organizationId: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { data: employees, isLoading } = useEmployees(tenantId);
  const options = employees?.filter((employee) => employee.organizationId === organizationId);

  return (
    <Select
      value={value || NONE_VALUE}
      onValueChange={(next) => onChange(next === NONE_VALUE ? '' : next)}
      disabled={disabled || !organizationId || isLoading}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={isLoading ? 'Loading…' : 'Select an employee'} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE_VALUE}>No owner</SelectItem>
        {options?.map((employee) => (
          <SelectItem key={employee.id} value={employee.id}>
            {employee.firstName} {employee.lastName} ({employee.employeeNumber})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
