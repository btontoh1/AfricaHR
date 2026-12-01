import { ApiProperty } from '@nestjs/swagger';
import {
  CeoDashboardFinancialSnapshotDto,
  CeoDashboardKpiSnapshotDto,
  CeoDashboardOutstandingDto,
  CeoDashboardOverdueActionItemDto,
  CeoDashboardPendingApprovalDto,
} from '../../ceo-dashboard/dto/ceo-dashboard-response.dto';

class CompanyWorkspaceDocumentDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() createdAt!: string;
}

export class CompanyWorkspaceResponseDto {
  @ApiProperty() organizationId!: string;
  @ApiProperty() legalName!: string;

  @ApiProperty({ description: 'When this snapshot was computed' })
  generatedAt!: string;
  @ApiProperty({ description: 'Start of the current-month period used for revenue/expense figures' })
  periodFrom!: string;
  @ApiProperty({ description: 'End of the current-month period (now)' })
  periodTo!: string;

  @ApiProperty({ description: 'Whether the Finance add-on is enabled for this tenant' })
  financeEnabled!: boolean;
  @ApiProperty({
    type: [CeoDashboardFinancialSnapshotDto],
    description: 'This organization only - at most one entry per currency it has activity in',
  })
  financial!: CeoDashboardFinancialSnapshotDto[];

  @ApiProperty({ type: [CeoDashboardPendingApprovalDto], description: 'This organization only' })
  pendingApprovals!: CeoDashboardPendingApprovalDto[];

  @ApiProperty({ description: 'Whether the Performance add-on is enabled for this tenant' })
  performanceEnabled!: boolean;
  @ApiProperty({
    type: CeoDashboardKpiSnapshotDto,
    nullable: true,
    description: 'null if no employee in this organization has a KPI result yet',
  })
  kpi!: CeoDashboardKpiSnapshotDto | null;

  @ApiProperty({ description: 'Whether the Invoicing add-on is enabled for this tenant' })
  invoicingEnabled!: boolean;
  @ApiProperty({ type: [CeoDashboardOutstandingDto], description: 'This organization only' })
  outstanding!: CeoDashboardOutstandingDto[];

  @ApiProperty({
    type: [CompanyWorkspaceDocumentDto],
    description: 'Most recent policies visible to this organization (group-wide or organization-specific)',
  })
  policies!: CompanyWorkspaceDocumentDto[];

  @ApiProperty({
    type: [CompanyWorkspaceDocumentDto],
    description: 'Most recent announcements visible to this organization (group-wide or organization-specific)',
  })
  announcements!: CompanyWorkspaceDocumentDto[];

  @ApiProperty({
    type: [CeoDashboardOverdueActionItemDto],
    description: 'This organization only - open action-register items past their due date',
  })
  overdueActionItems!: CeoDashboardOverdueActionItemDto[];
}
