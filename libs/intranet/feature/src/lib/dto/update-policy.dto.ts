import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsUUID } from 'class-validator';

/**
 * Deliberately narrow - a Policy's content is versioned via supersedesId,
 * not edited in place (see PolicyService.create's own doc comment), but
 * ownership and the review date are metadata that legitimately change
 * without a new version.
 */
export class UpdatePolicyDto {
  @ApiPropertyOptional({ description: 'Set to null to clear the owner', nullable: true })
  @IsOptional()
  @IsUUID()
  ownerEmployeeId?: string | null;

  @ApiPropertyOptional({ description: 'Set to null to clear the review date', nullable: true })
  @IsOptional()
  @IsDateString()
  reviewDate?: string | null;
}
