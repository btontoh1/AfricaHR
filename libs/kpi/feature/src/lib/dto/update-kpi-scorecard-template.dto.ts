import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsOptional, IsString, Length, ValidateNested } from 'class-validator';
import { KpiScorecardLineDto } from './kpi-scorecard-line.dto';

export class UpdateKpiScorecardTemplateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string;

  @ApiPropertyOptional({
    description:
      'What this role can approve on its own, what needs sign-off, and which lines are shared with another role - informational only, never enforced.',
  })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  authorityNotes?: string;

  @ApiPropertyOptional({
    type: KpiScorecardLineDto,
    isArray: true,
    description: 'When provided, replaces the whole line set - omit to leave the existing lines unchanged',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => KpiScorecardLineDto)
  lines?: KpiScorecardLineDto[];
}
