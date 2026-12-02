import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DecisionStatus } from '@prisma/client';

export class DecisionResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() meetingMinutesId!: string;
  @ApiProperty() decisionText!: string;
  @ApiPropertyOptional({ nullable: true }) ownerEmployeeId?: string | null;
  @ApiPropertyOptional({ nullable: true }) ownerName?: string | null;
  @ApiPropertyOptional({ nullable: true }) dueDate?: string | null;
  @ApiProperty({ enum: Object.values(DecisionStatus) }) status!: DecisionStatus;
  @ApiProperty({ description: 'status is OPEN and dueDate has already passed' })
  isOverdue!: boolean;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}
