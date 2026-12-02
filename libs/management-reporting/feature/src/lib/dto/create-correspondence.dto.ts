import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CorrespondenceDirection } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateCorrespondenceDto {
  @ApiProperty({ enum: Object.values(CorrespondenceDirection) })
  @IsEnum(CorrespondenceDirection)
  direction!: CorrespondenceDirection;

  @ApiProperty({ description: "The external party's name/organization", example: 'Accra City Hotel' })
  @IsString()
  @Length(1, 200)
  counterpart!: string;

  @ApiProperty({ example: 'Conference room booking for the Q1 retreat' })
  @IsString()
  @Length(1, 200)
  subject!: string;

  @ApiProperty()
  @IsDateString()
  correspondenceDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 5000)
  summary?: string;

  @ApiPropertyOptional({ description: 'The employee who handled this correspondence' })
  @IsOptional()
  @IsUUID()
  ownerEmployeeId?: string;
}
