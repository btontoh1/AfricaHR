import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class KpiScorecardLineResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  measurementMethod!: string;

  @ApiProperty()
  targetDescription!: string;

  @ApiProperty()
  weight!: number;

  @ApiProperty()
  evidenceRequired!: boolean;

  @ApiPropertyOptional()
  attributableToStaffByDefault!: boolean;
}
