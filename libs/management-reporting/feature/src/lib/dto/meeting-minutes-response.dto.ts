import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DecisionResponseDto } from './decision-response.dto';

export class MeetingMinutesResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() organizationId!: string;
  @ApiProperty() title!: string;
  @ApiProperty() meetingDate!: string;
  @ApiPropertyOptional({ nullable: true }) attendees?: string | null;
  @ApiPropertyOptional({ nullable: true }) notes?: string | null;
  @ApiProperty({ type: DecisionResponseDto, isArray: true }) decisions!: DecisionResponseDto[];
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}
