import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { KpiScorecardLineResponseDto } from './kpi-scorecard-line-response.dto';

export class KpiScorecardTemplateResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  organizationId!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiPropertyOptional()
  authorityNotes?: string | null;

  @ApiProperty({ type: KpiScorecardLineResponseDto, isArray: true })
  lines!: KpiScorecardLineResponseDto[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
