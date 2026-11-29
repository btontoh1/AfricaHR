import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class KpiDashboardWeekDto {
  @ApiProperty() weekStart!: string;
  @ApiPropertyOptional({ nullable: true }) score?: number | null;
}

export class KpiDashboardEntryDto {
  @ApiProperty() employeeId!: string;
  @ApiProperty() employeeName!: string;
  @ApiPropertyOptional({ nullable: true }) organizationUnitId?: string | null;
  @ApiPropertyOptional({ nullable: true, description: "The most recent week's score." })
  currentScore?: number | null;
  @ApiProperty({ type: KpiDashboardWeekDto, isArray: true, description: 'Oldest to newest, up to the requested number of weeks.' })
  weeklyScores!: KpiDashboardWeekDto[];
}
