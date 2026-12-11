import { BadRequestException, Injectable } from '@nestjs/common';
import { StatutoryRemittanceReportRepository } from '@africahr/reporting-data-access';
import {
  StatutoryRemittanceByCountry,
  summarizeStatutoryRemittance,
} from '@africahr/reporting-domain';

export interface StatutoryRemittanceReportParams {
  organizationId?: string;
  from?: string;
  to?: string;
}

@Injectable()
export class StatutoryRemittanceReportService {
  constructor(private readonly statutoryRemittance: StatutoryRemittanceReportRepository) {}

  async generate(
    tenantId: string,
    params: StatutoryRemittanceReportParams,
  ): Promise<StatutoryRemittanceByCountry[]> {
    if (!params.from || !params.to) {
      throw new BadRequestException('from and to query parameters are required');
    }

    const entries = await this.statutoryRemittance.listPayslipRemittances(tenantId, {
      organizationId: params.organizationId,
      from: new Date(params.from),
      to: new Date(params.to),
    });

    return summarizeStatutoryRemittance(entries);
  }
}
