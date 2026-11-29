import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class KpiResultLineResponseDto {
  @ApiPropertyOptional({ description: 'Present on the current-week form - groups lines by which scorecard they belong to.' })
  templateName?: string;

  @ApiProperty()
  assignmentId!: string;

  @ApiPropertyOptional({ nullable: true, description: 'Best-effort reference to the live KpiScorecardLine - absent if the template has since changed.' })
  scorecardLineId?: string | null;

  @ApiProperty()
  kpiName!: string;

  @ApiProperty()
  measurementMethod!: string;

  @ApiProperty()
  targetDescription!: string;

  @ApiProperty()
  weight!: number;

  @ApiProperty()
  evidenceRequired!: boolean;

  @ApiProperty()
  countsTowardScore!: boolean;

  @ApiPropertyOptional({ description: 'Empty on the blank current-week form; filled once a result is submitted.' })
  actualResult?: string;

  @ApiPropertyOptional()
  achievementPercent?: number;

  @ApiPropertyOptional()
  evidence?: string;

  @ApiPropertyOptional()
  explanation?: string;

  @ApiPropertyOptional()
  nextAction?: string;

  @ApiPropertyOptional()
  nextActionDueDate?: string;
}
