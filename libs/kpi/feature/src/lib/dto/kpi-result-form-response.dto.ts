import { ApiProperty } from '@nestjs/swagger';
import { KpiResultLineResponseDto } from './kpi-result-line-response.dto';

export class KpiResultFormResponseDto {
  @ApiProperty() weekStart!: string;
  @ApiProperty({ type: KpiResultLineResponseDto, isArray: true }) lines!: KpiResultLineResponseDto[];
}
