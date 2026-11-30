import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsOptional, IsString, Length, ValidateNested } from 'class-validator';
import { DelegationOfAuthorityLimitDto } from './delegation-of-authority-limit.dto';

export class UpdateDelegationOfAuthorityDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 200)
  roleName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  notes?: string;

  @ApiPropertyOptional({
    type: DelegationOfAuthorityLimitDto,
    isArray: true,
    description: 'When provided, replaces the whole limit set - omit to leave the existing limits unchanged',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => DelegationOfAuthorityLimitDto)
  limits?: DelegationOfAuthorityLimitDto[];
}
