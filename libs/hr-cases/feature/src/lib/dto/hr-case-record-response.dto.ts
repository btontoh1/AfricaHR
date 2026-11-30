import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HrCaseRecordGrantResponseDto } from './hr-case-record-grant-response.dto';

export class HrCaseRecordResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  employeeId!: string;

  @ApiProperty()
  employeeName!: string;

  @ApiProperty()
  category!: string;

  @ApiProperty()
  summary!: string;

  @ApiPropertyOptional({ nullable: true })
  details?: string | null;

  @ApiProperty({ type: HrCaseRecordGrantResponseDto, isArray: true })
  accessGrants!: HrCaseRecordGrantResponseDto[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
