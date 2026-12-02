import { ApiPropertyOptional } from '@nestjs/swagger';
import { DecisionStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class UpdateDecisionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 2000)
  decisionText?: string;

  @ApiPropertyOptional({
    description: 'The employee responsible for following through. Set to null to clear.',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  ownerEmployeeId?: string | null;

  @ApiPropertyOptional({ description: 'Set to null to clear.', nullable: true })
  @IsOptional()
  @IsDateString()
  dueDate?: string | null;

  @ApiPropertyOptional({ enum: Object.values(DecisionStatus) })
  @IsOptional()
  @IsEnum(DecisionStatus)
  status?: DecisionStatus;
}
