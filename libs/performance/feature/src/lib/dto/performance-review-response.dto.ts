import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PerformanceReviewStatus } from '@prisma/client';

export class PerformanceReviewResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() tenantId!: string;
  @ApiProperty() employeeId!: string;
  @ApiProperty() cycleId!: string;
  @ApiProperty({ enum: Object.values(PerformanceReviewStatus) }) status!: PerformanceReviewStatus;
  @ApiPropertyOptional({ nullable: true }) selfRating?: number | null;
  @ApiPropertyOptional({ nullable: true }) selfComments?: string | null;
  @ApiPropertyOptional({ nullable: true }) selfSubmittedAt?: string | null;
  @ApiPropertyOptional({ nullable: true }) managerRating?: number | null;
  @ApiPropertyOptional({ nullable: true }) managerComments?: string | null;
  @ApiPropertyOptional({ nullable: true }) managerUserId?: string | null;
  @ApiPropertyOptional({ nullable: true }) managerReviewedAt?: string | null;
  @ApiPropertyOptional({ nullable: true, description: 'Areas to develop, identified by the manager' })
  trainingNeeds?: string | null;
  @ApiPropertyOptional({ nullable: true, description: 'The concrete plan for addressing trainingNeeds' })
  developmentPlan?: string | null;
  @ApiPropertyOptional({ nullable: true, description: "The employee's formal right of response - written only once, after status is COMPLETED" })
  employeeResponse?: string | null;
  @ApiPropertyOptional({ nullable: true }) employeeRespondedAt?: string | null;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}
