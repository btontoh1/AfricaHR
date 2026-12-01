import { ApiProperty } from '@nestjs/swagger';
import { PerformanceReviewCycleStatus, PerformanceReviewCycleType } from '@prisma/client';

export class ReviewCycleResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() tenantId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: Object.values(PerformanceReviewCycleType) }) type!: PerformanceReviewCycleType;
  @ApiProperty() startDate!: string;
  @ApiProperty() endDate!: string;
  @ApiProperty({ enum: Object.values(PerformanceReviewCycleStatus) }) status!: PerformanceReviewCycleStatus;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}
