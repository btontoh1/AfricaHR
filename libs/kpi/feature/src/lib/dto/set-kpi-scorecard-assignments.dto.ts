import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsNumber, IsUUID, Max, Min, ValidateNested } from 'class-validator';

export class KpiScorecardAssignmentInputDto {
  @ApiProperty()
  @IsUUID()
  templateId!: string;

  @ApiProperty({
    example: 100,
    description: "This scorecard's share of the employee's overall appraisal score - every assignment's weight must sum to 100 (e.g. 60/40 for a combined role)",
  })
  @IsNumber()
  @Min(0)
  @Max(100)
  weight!: number;
}

export class SetKpiScorecardAssignmentsDto {
  @ApiProperty({ type: KpiScorecardAssignmentInputDto, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => KpiScorecardAssignmentInputDto)
  assignments!: KpiScorecardAssignmentInputDto[];
}
