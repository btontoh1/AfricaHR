import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class KpiScorecardAssignmentResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  templateId!: string;

  @ApiProperty()
  templateName!: string;

  @ApiProperty()
  weight!: number;

  @ApiProperty()
  effectiveFrom!: string;

  @ApiPropertyOptional()
  effectiveTo?: string | null;
}
