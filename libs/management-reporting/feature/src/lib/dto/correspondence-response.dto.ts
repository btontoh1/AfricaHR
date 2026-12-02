import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CorrespondenceDirection, CorrespondenceStatus } from '@prisma/client';

export class CorrespondenceResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() organizationId!: string;
  @ApiProperty({ enum: Object.values(CorrespondenceDirection) }) direction!: CorrespondenceDirection;
  @ApiProperty() counterpart!: string;
  @ApiProperty() subject!: string;
  @ApiProperty() correspondenceDate!: string;
  @ApiPropertyOptional({ nullable: true }) summary?: string | null;
  @ApiPropertyOptional({ nullable: true }) ownerEmployeeId?: string | null;
  @ApiPropertyOptional({ nullable: true }) ownerName?: string | null;
  @ApiProperty({ enum: Object.values(CorrespondenceStatus) }) status!: CorrespondenceStatus;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}
