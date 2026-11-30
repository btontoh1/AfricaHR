import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DelegationAuthorityLevel } from '@prisma/client';

export class DelegationOfAuthorityLimitResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty()
  decisionType!: string;

  @ApiProperty({ enum: Object.values(DelegationAuthorityLevel) })
  authorityLevel!: DelegationAuthorityLevel;

  @ApiPropertyOptional({ nullable: true })
  limitAmount?: number | null;

  @ApiPropertyOptional({ nullable: true })
  currency?: string | null;

  @ApiPropertyOptional({ nullable: true })
  notes?: string | null;
}
