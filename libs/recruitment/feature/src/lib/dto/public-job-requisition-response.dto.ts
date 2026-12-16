import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EmploymentType } from '@prisma/client';

/**
 * Deliberately narrow — this is what an anonymous candidate on a company's
 * own careers page sees, so it excludes tenantId, organizationId, openings,
 * and every other internal field JobRequisitionResponseDto carries.
 */
export class PublicJobRequisitionResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiPropertyOptional({ nullable: true }) description?: string | null;
  @ApiProperty({ enum: Object.values(EmploymentType) }) employmentType!: EmploymentType;
  /** The hiring organization's own display name (tradingName, or legalName if it has none set) - so a candidate knows who they're applying to. */
  @ApiProperty() organizationName!: string;
}
