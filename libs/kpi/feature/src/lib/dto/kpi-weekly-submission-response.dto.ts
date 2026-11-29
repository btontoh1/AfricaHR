import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { KpiResultLineResponseDto } from './kpi-result-line-response.dto';

export class KpiWeeklySubmissionResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() employeeId!: string;
  /** Present only on head/tenant-wide listings - the reporting employee's own submission omits it. */
  @ApiPropertyOptional() employeeName?: string;
  @ApiPropertyOptional({ nullable: true }) organizationUnitId?: string | null;
  @ApiProperty() weekStart!: string;
  @ApiPropertyOptional({ nullable: true }) submittedAt?: string | null;
  @ApiProperty() isLate!: boolean;
  @ApiProperty() createdAt!: string;
  @ApiPropertyOptional({
    nullable: true,
    description:
      'Weighted average achievement across all countable, answered result lines - null until at least one line with an achievement percentage is submitted.',
  })
  score?: number | null;
  @ApiProperty({ type: KpiResultLineResponseDto, isArray: true }) results!: KpiResultLineResponseDto[];
}
