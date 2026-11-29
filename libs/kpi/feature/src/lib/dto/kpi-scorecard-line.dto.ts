import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';

export class KpiScorecardLineDto {
  @ApiProperty({ example: 'Sales target achievement' })
  @IsString()
  @Length(1, 200)
  name!: string;

  @ApiProperty({ example: 'Actual booking value ÷ assigned target' })
  @IsString()
  @Length(1, 500)
  measurementMethod!: string;

  @ApiProperty({ example: 'At least 100%' })
  @IsString()
  @Length(1, 200)
  targetDescription!: string;

  @ApiProperty({ example: 25, description: "Percentage weight within this scorecard - all lines' weights must sum to 100" })
  @IsNumber()
  @Min(0)
  @Max(100)
  weight!: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  evidenceRequired?: boolean;

  @ApiPropertyOptional({
    default: true,
    description: 'Whether a result against this line counts toward the officer\'s score by default - set false for lines routinely affected by causes outside their control (e.g. embassy decisions, airline-controlled delays)',
  })
  @IsOptional()
  @IsBoolean()
  attributableToStaffByDefault?: boolean;
}
