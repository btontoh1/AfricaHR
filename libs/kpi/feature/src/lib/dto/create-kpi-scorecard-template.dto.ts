import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsOptional, IsString, IsUUID, Length, ValidateNested } from 'class-validator';
import { KpiScorecardLineDto } from './kpi-scorecard-line.dto';

export class CreateKpiScorecardTemplateDto {
  @ApiProperty()
  @IsUUID()
  organizationId!: string;

  @ApiProperty({ example: 'Sales Officer' })
  @IsString()
  @Length(1, 200)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  description?: string;

  @ApiPropertyOptional({
    example: 'Can approve expenses up to GHS 500. Discounts and payment plans need Director sign-off.',
    description:
      'What this role can approve on its own, what needs sign-off, and which lines are shared with another role - informational only, never enforced.',
  })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  authorityNotes?: string;

  @ApiProperty({ type: KpiScorecardLineDto, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => KpiScorecardLineDto)
  lines!: KpiScorecardLineDto[];
}
