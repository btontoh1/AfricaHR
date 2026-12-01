import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class CeoDashboardOrganizationDto {
  @ApiProperty() id!: string;
  @ApiProperty() legalName!: string;
}

export class CeoDashboardFinancialSnapshotDto {
  @ApiProperty() organizationId!: string;
  @ApiProperty() currency!: string;
  @ApiProperty({ description: 'Revenue posted so far in the current period' })
  revenue!: number;
  @ApiProperty() expenses!: number;
  @ApiProperty() netProfit!: number;
  @ApiPropertyOptional({
    nullable: true,
    description: "Cash and bank balance as of now - null if this organization's chart of accounts has no activity yet",
  })
  cashBalance!: number | null;
}

export class CeoDashboardPendingApprovalDto {
  @ApiProperty({ enum: ['FINANCE_JOURNAL_ENTRY', 'LEAVE_REQUEST'] })
  source!: 'FINANCE_JOURNAL_ENTRY' | 'LEAVE_REQUEST';
  @ApiProperty() id!: string;
  @ApiProperty() organizationId!: string;
  @ApiProperty() description!: string;
  @ApiProperty() createdAt!: string;
  @ApiProperty({ description: 'Frontend route where this can be acted on' })
  linkPath!: string;
}

export class CeoDashboardKpiSnapshotDto {
  @ApiProperty() organizationId!: string;
  @ApiPropertyOptional({ nullable: true, description: "This period's average KPI achievement score (0-100) across employees with a submitted result - null if no one has submitted yet" })
  averageScore!: number | null;
  @ApiProperty({ description: 'How many employees contributed to averageScore' })
  employeeCount!: number;
}

export class CeoDashboardOverdueActionItemDto {
  @ApiProperty() id!: string;
  @ApiProperty() organizationId!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ description: 'The employee responsible for this action' })
  assignedToName!: string;
  @ApiProperty() dueDate!: string;
  @ApiProperty({ description: 'Frontend route where this can be acted on' })
  linkPath!: string;
}

export class CeoDashboardOutstandingDto {
  @ApiProperty() organizationId!: string;
  @ApiProperty() currency!: string;
  @ApiProperty({ description: 'Total unpaid customer invoices' })
  receivablesTotal!: number;
  @ApiProperty({ description: 'Portion of receivablesTotal already past its due date' })
  receivablesOverdue!: number;
  @ApiProperty({ description: 'Total unpaid/partially-paid vendor bills' })
  payablesTotal!: number;
  @ApiProperty({ description: 'Portion of payablesTotal already past its due date' })
  payablesOverdue!: number;
}

export class CeoDashboardResponseDto {
  @ApiProperty({ description: 'When this snapshot was computed' })
  generatedAt!: string;
  @ApiProperty({ description: 'Start of the current-month period used for revenue/expense figures' })
  periodFrom!: string;
  @ApiProperty({ description: 'End of the current-month period (now)' })
  periodTo!: string;

  @ApiProperty({ type: [CeoDashboardOrganizationDto] })
  organizations!: CeoDashboardOrganizationDto[];

  @ApiProperty({ description: 'Whether the Finance add-on is enabled - financial/pendingApprovals(FINANCE_JOURNAL_ENTRY) are empty when false' })
  financeEnabled!: boolean;
  @ApiProperty({ type: [CeoDashboardFinancialSnapshotDto] })
  financial!: CeoDashboardFinancialSnapshotDto[];

  @ApiProperty({ type: [CeoDashboardPendingApprovalDto] })
  pendingApprovals!: CeoDashboardPendingApprovalDto[];

  @ApiProperty({ description: 'Whether the Performance add-on is enabled - kpiSnapshot is empty when false' })
  performanceEnabled!: boolean;
  @ApiProperty({ type: [CeoDashboardKpiSnapshotDto] })
  kpiSnapshot!: CeoDashboardKpiSnapshotDto[];

  @ApiProperty({ description: 'Whether the Invoicing add-on is enabled - outstanding.receivables* are 0 when false (payables are always available)' })
  invoicingEnabled!: boolean;
  @ApiProperty({ type: [CeoDashboardOutstandingDto] })
  outstanding!: CeoDashboardOutstandingDto[];

  @ApiProperty({
    type: [CeoDashboardOverdueActionItemDto],
    description: 'Open action-register items past their due date, across every organization - the "approvals and follow-ups" register',
  })
  overdueActionItems!: CeoDashboardOverdueActionItemDto[];
}
