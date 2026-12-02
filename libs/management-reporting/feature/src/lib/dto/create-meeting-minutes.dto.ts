import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, Length } from 'class-validator';

export class CreateMeetingMinutesDto {
  @ApiProperty({ example: 'Weekly ops review' })
  @IsString()
  @Length(1, 200)
  title!: string;

  @ApiProperty()
  @IsDateString()
  meetingDate!: string;

  @ApiPropertyOptional({ example: 'Jane Doe, John Smith' })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  attendees?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 10000)
  notes?: string;
}
