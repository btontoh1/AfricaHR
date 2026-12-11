import { ApiProperty } from '@nestjs/swagger';

export class StatutoryRemittanceLineDto {
  @ApiProperty() employeeId!: string;
  @ApiProperty() employeeName!: string;
  @ApiProperty() ssnitEmployee!: number;
  @ApiProperty() ssnitEmployer!: number;
  @ApiProperty() ssnitTotal!: number;
  @ApiProperty() payeTax!: number;
  @ApiProperty() ghanaTier2PensionEmployer!: number;
}

/**
 * One entry per country present in the period - never blended together,
 * since each country's institutions and currency are distinct. See
 * summarizeStatutoryRemittance in reporting-domain.
 */
export class StatutoryRemittanceByCountryDto {
  @ApiProperty() countryCode!: string;
  @ApiProperty() currency!: string;
  @ApiProperty() payslipCount!: number;
  @ApiProperty() totalSsnitEmployee!: number;
  @ApiProperty() totalSsnitEmployer!: number;
  @ApiProperty() totalSsnit!: number;
  @ApiProperty() totalPayeTax!: number;
  @ApiProperty() totalGhanaTier2PensionEmployer!: number;
  @ApiProperty({ type: StatutoryRemittanceLineDto, isArray: true }) lines!: StatutoryRemittanceLineDto[];
}
