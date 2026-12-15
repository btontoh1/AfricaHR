import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AudienceScope } from '@prisma/client';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreatePolicyDto {
  @ApiProperty({ example: 'Annual Leave Policy' })
  @IsString()
  @Length(1, 200)
  title!: string;

  @ApiProperty({ example: 'Leave', description: 'Free-form folder for the staff-facing view, e.g. Leave, Conduct, Finance' })
  @IsString()
  @Length(1, 100)
  folder!: string;

  @ApiProperty({ example: 'annual-leave-policy.pdf' })
  @IsString()
  @Length(1, 255)
  fileName!: string;

  @ApiProperty({
    description:
      'The storageKey returned by POST /policies/upload-url - only send this after the PUT to its uploadUrl has succeeded. The server verifies the object actually exists in storage before publishing the policy.',
  })
  @IsString()
  @Length(1, 500)
  storageKey!: string;

  @ApiProperty({ enum: Object.values(AudienceScope) })
  @IsEnum(AudienceScope)
  audienceScope!: AudienceScope;

  @ApiPropertyOptional({
    description: 'Required when audienceScope is ORGANIZATION; rejected otherwise.',
  })
  @IsOptional()
  @IsUUID()
  organizationId?: string;

  @ApiPropertyOptional({
    description: 'Required when audienceScope is ORGANIZATION_UNIT; rejected otherwise.',
  })
  @IsOptional()
  @IsUUID()
  organizationUnitId?: string;

  @ApiPropertyOptional({
    description:
      'The earlier version this replaces, if any - that version is kept (not deleted) so its existing read receipts stay meaningful history.',
  })
  @IsOptional()
  @IsUUID()
  supersedesId?: string;

  @ApiPropertyOptional({ description: 'The staff member responsible for keeping this policy current' })
  @IsOptional()
  @IsUUID()
  ownerEmployeeId?: string;

  @ApiPropertyOptional({ description: 'When this policy is next due for review' })
  @IsOptional()
  @IsDateString()
  reviewDate?: string;
}
