import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PerformanceReviewCycleType } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString, Length } from 'class-validator';

export class CreateReviewCycleDto {
  @ApiProperty({ example: 'Q1 2026 Review' })
  @IsString()
  @Length(1, 100)
  name!: string;

  @ApiPropertyOptional({
    enum: Object.values(PerformanceReviewCycleType),
    description: 'Defaults to STANDARD. PROBATION is for a one-off end-of-probation review.',
  })
  @IsOptional()
  @IsEnum(PerformanceReviewCycleType)
  type?: PerformanceReviewCycleType;

  @ApiProperty()
  @IsDateString()
  startDate!: string;

  @ApiProperty()
  @IsDateString()
  endDate!: string;
}
