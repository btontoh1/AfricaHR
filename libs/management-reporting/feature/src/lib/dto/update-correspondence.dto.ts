import { ApiPropertyOptional } from '@nestjs/swagger';
import { CorrespondenceDirection, CorrespondenceStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class UpdateCorrespondenceDto {
  @ApiPropertyOptional({ enum: Object.values(CorrespondenceDirection) })
  @IsOptional()
  @IsEnum(CorrespondenceDirection)
  direction?: CorrespondenceDirection;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 200)
  counterpart?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 200)
  subject?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  correspondenceDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 5000)
  summary?: string;

  @ApiPropertyOptional({
    description: 'The employee who handled this correspondence. Set to null to clear.',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  ownerEmployeeId?: string | null;

  @ApiPropertyOptional({ enum: Object.values(CorrespondenceStatus) })
  @IsOptional()
  @IsEnum(CorrespondenceStatus)
  status?: CorrespondenceStatus;
}
