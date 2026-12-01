import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class SubmitManagerAssessmentDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  managerRating!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  managerComments?: string;

  @ApiPropertyOptional({ description: 'Areas to develop, identified by the manager' })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  trainingNeeds?: string;

  @ApiPropertyOptional({ description: 'The concrete plan for addressing trainingNeeds (courses, stretch assignments, etc)' })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  developmentPlan?: string;
}
