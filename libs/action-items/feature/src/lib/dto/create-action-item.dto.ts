import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateActionItemDto {
  @ApiProperty({ example: 'Renew office lease' })
  @IsString()
  @Length(1, 200)
  title!: string;

  @ApiPropertyOptional({ example: 'Lease expires end of month - confirm renewal terms with the landlord.' })
  @IsOptional()
  @IsString()
  @Length(0, 5000)
  description?: string;

  @ApiProperty({ description: 'The employee responsible for this action' })
  @IsUUID()
  assignedToEmployeeId!: string;

  @ApiProperty()
  @IsDateString()
  dueDate!: string;
}
