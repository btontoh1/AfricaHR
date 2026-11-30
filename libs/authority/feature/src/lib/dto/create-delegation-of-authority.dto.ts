import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsOptional, IsString, IsUUID, Length, ValidateNested } from 'class-validator';
import { DelegationOfAuthorityLimitDto } from './delegation-of-authority-limit.dto';

export class CreateDelegationOfAuthorityDto {
  @ApiProperty()
  @IsUUID()
  organizationId!: string;

  @ApiProperty({ example: 'Director' })
  @IsString()
  @Length(1, 200)
  roleName!: string;

  @ApiPropertyOptional({ example: 'Reviewed annually with the board.' })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  notes?: string;

  @ApiProperty({ type: DelegationOfAuthorityLimitDto, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => DelegationOfAuthorityLimitDto)
  limits!: DelegationOfAuthorityLimitDto[];
}
