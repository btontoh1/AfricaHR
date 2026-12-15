import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Length } from 'class-validator';

// Signed PUT URLs are scoped to a single Content-Type (part of what's
// signed) - restricting it here to what an HR policy document reasonably
// is doubles as the only file-type enforcement this flow gets, same
// posture as RequestVerificationDocumentUploadDto.
const ALLOWED_CONTENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export class RequestPolicyUploadUrlDto {
  @ApiProperty({ example: 'annual-leave-policy.pdf' })
  @IsString()
  @Length(1, 255)
  fileName!: string;

  @ApiProperty({ enum: ALLOWED_CONTENT_TYPES })
  @IsIn(ALLOWED_CONTENT_TYPES)
  contentType!: string;
}
