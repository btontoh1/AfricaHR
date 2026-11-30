import { ApiProperty } from '@nestjs/swagger';

export class HrCaseRecordGrantResponseDto {
  @ApiProperty()
  userId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  grantedAt!: string;
}
