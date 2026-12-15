import { ApiProperty } from '@nestjs/swagger';

export class PolicyUploadUrlResponseDto {
  @ApiProperty()
  uploadUrl!: string;

  @ApiProperty({ description: 'Pass this back to POST /policies once the PUT to uploadUrl succeeds' })
  storageKey!: string;
}
