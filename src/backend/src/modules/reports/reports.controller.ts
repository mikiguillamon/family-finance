import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";

@Controller("reports")
@UseGuards(FakeAuthGuard)
export class ReportsController {
  constructor(private readonly financeService: FinanceService) {}

  @Get("monthly")
  monthly(
    @Query("workspaceId") workspaceId: string,
    @Query("month") month: string
  ) {
    return this.financeService.getMonthlyReport(workspaceId, month);
  }

  @Get("annual")
  annual(
    @Query("workspaceId") workspaceId: string,
    @Query("year") year = "2026"
  ) {
    return this.financeService.getAnnualReport(workspaceId, Number(year));
  }
}
