import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateHrCaseRecordGrantDto {
  @ApiProperty()
  @IsUUID()
  granteeUserId!: string;
}
