import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { KpiDashboardWeekDto } from './kpi-dashboard-response.dto';

export class KpiCycleSummaryResponseDto {
  @ApiProperty() employeeId!: string;
  @ApiPropertyOptional({ nullable: true, description: 'Mean of the weeks in range that have a score.' })
  averageScore?: number | null;
  @ApiProperty({ description: 'How many week-start boundaries fall within the requested range.' })
  weeksInRange!: number;
  @ApiProperty({ description: 'How many of those weeks have a submission with a computable score.' })
  weeksSubmitted!: number;
  @ApiProperty({ type: KpiDashboardWeekDto, isArray: true, description: 'Oldest to newest.' })
  weeklyScores!: KpiDashboardWeekDto[];
}
