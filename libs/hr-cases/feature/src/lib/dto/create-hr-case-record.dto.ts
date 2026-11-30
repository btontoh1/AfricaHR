import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateHrCaseRecordDto {
  @ApiProperty()
  @IsUUID()
  employeeId!: string;

  @ApiProperty({ example: 'Grievance' })
  @IsString()
  @Length(1, 200)
  category!: string;

  @ApiProperty({ example: 'Workplace conduct complaint raised by a colleague.' })
  @IsString()
  @Length(1, 500)
  summary!: string;

  @ApiPropertyOptional({ example: 'Full account of the incident, witnesses, and next steps.' })
  @IsOptional()
  @IsString()
  @Length(0, 10000)
  details?: string;
}
