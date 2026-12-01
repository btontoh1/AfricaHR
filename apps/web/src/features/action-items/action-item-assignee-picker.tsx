'use client';

import { useEmployees } from '@/features/employees/queries';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

/** EmployeePicker filtered to one organization - an action item's assignee must belong to the organization it's created for. */
export function ActionItemAssigneePicker({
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
    <Select value={value} onValueChange={onChange} disabled={disabled || !organizationId || isLoading}>
      <SelectTrigger className="w-full">
        <SelectValue
          placeholder={!organizationId ? 'Select an organization first' : isLoading ? 'Loading…' : 'Select an employee'}
        />
      </SelectTrigger>
      <SelectContent>
        {options?.map((employee) => (
          <SelectItem key={employee.id} value={employee.id}>
            {employee.firstName} {employee.lastName} ({employee.employeeNumber})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
