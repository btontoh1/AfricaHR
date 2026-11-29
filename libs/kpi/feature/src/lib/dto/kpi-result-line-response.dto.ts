import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class KpiResultLineResponseDto {
  @ApiPropertyOptional({ description: 'Which scorecard this line belongs to - looked up live from the assignment.' })
  templateName?: string;

  @ApiPropertyOptional({
    nullable: true,
    description:
      "The scorecard's current authority & ownership notes (Phase D) - looked up live, so this reflects the officer's delegated authority today, not at submission time.",
  })
  authorityNotes?: string | null;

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
