import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class SubmitKpiResultLineDto {
  @ApiProperty({ description: 'The live KpiScorecardLine id this result measures - looked up and snapshotted server-side.' })
  @IsUUID()
  scorecardLineId!: string;

  @ApiProperty({ example: '92% of monthly target' })
  @IsString()
  @Length(1, 1000)
  actualResult!: string;

  @ApiPropertyOptional({ example: 92, description: 'Self-assessed achievement percentage - may exceed 100 for over-achievement.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1000)
  achievementPercent?: number;

  @ApiPropertyOptional({ description: 'Required when the KPI line has evidenceRequired set.' })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  evidence?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  explanation?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 500)
  nextAction?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  nextActionDueDate?: string;

  @ApiPropertyOptional({
    description:
      "Overrides the line's attributableToStaffByDefault for this specific week - set false when this result was genuinely outside the officer's control (e.g. an embassy decision).",
  })
  @IsOptional()
  @IsBoolean()
  countsTowardScore?: boolean;
}

export class SubmitKpiResultsDto {
  @ApiProperty({ example: '2026-11-23', description: "Any date within the current week - must be this week's." })
  @IsDateString()
  weekStart!: string;

  @ApiProperty({ type: SubmitKpiResultLineDto, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SubmitKpiResultLineDto)
  results!: SubmitKpiResultLineDto[];
}
