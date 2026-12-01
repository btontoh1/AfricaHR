import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ActionItemStatus } from '@prisma/client';

export class ActionItemResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() organizationId!: string;
  @ApiProperty() title!: string;
  @ApiPropertyOptional({ nullable: true }) description?: string | null;
  @ApiProperty() assignedToEmployeeId!: string;
  @ApiProperty() assignedToName!: string;
  @ApiProperty() dueDate!: string;
  @ApiProperty({ enum: Object.values(ActionItemStatus) }) status!: ActionItemStatus;
  @ApiProperty({ description: 'status is OPEN and dueDate has already passed' })
  isOverdue!: boolean;
  @ApiPropertyOptional({ nullable: true }) completedAt?: string | null;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}
