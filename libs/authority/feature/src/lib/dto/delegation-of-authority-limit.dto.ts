import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DelegationAuthorityLevel } from '@prisma/client';
import { IsEnum, IsNumber, IsOptional, IsString, Length, Matches, Min, ValidateIf } from 'class-validator';

export class DelegationOfAuthorityLimitDto {
  @ApiProperty({ example: 'Expenditure approval' })
  @IsString()
  @Length(1, 200)
  decisionType!: string;

  @ApiProperty({ enum: Object.values(DelegationAuthorityLevel) })
  @IsEnum(DelegationAuthorityLevel)
  authorityLevel!: DelegationAuthorityLevel;

  @ApiPropertyOptional({ description: 'Required (and only used) when authorityLevel is UP_TO_LIMIT.' })
  @ValidateIf((dto) => dto.authorityLevel === DelegationAuthorityLevel.UP_TO_LIMIT)
  @IsNumber()
  @Min(0.01)
  limitAmount?: number;

  @ApiPropertyOptional({ example: 'GHS', description: 'Required (and only used) when authorityLevel is UP_TO_LIMIT.' })
  @ValidateIf((dto) => dto.authorityLevel === DelegationAuthorityLevel.UP_TO_LIMIT)
  @IsString()
  @Matches(/^[A-Z]{3}$/, { message: 'currency must be a 3-letter ISO 4217 code' })
  currency?: string;

  @ApiPropertyOptional({ example: 'Above the limit needs the Director\'s written sign-off.' })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  notes?: string;
}
