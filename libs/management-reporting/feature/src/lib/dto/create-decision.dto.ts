import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateDecisionDto {
  @ApiProperty({ example: 'Approve the new vendor contract' })
  @IsString()
  @Length(1, 2000)
  decisionText!: string;

  @ApiPropertyOptional({ description: 'The employee responsible for following through on this decision' })
  @IsOptional()
  @IsUUID()
  ownerEmployeeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
