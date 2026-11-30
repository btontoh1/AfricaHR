import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DelegationOfAuthorityLimitResponseDto } from './delegation-of-authority-limit-response.dto';

export class DelegationOfAuthorityResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  organizationId!: string;

  @ApiProperty()
  roleName!: string;

  @ApiPropertyOptional({ nullable: true })
  notes?: string | null;

  @ApiProperty({ type: DelegationOfAuthorityLimitResponseDto, isArray: true })
  limits!: DelegationOfAuthorityLimitResponseDto[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
