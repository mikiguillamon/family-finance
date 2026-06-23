import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";
import { Currency } from "@family-finance/domain";

@Controller("dashboard")
@UseGuards(FakeAuthGuard)
export class DashboardController {
  constructor(private readonly financeService: FinanceService) {}

  @Get("summary")
  summary(
    @Query("workspaceId") workspaceId: string,
    @Query("currency") currency = "EUR",
    @Query("year") year = "2026"
  ) {
    return this.financeService.getDashboardSummary(
      workspaceId,
      currency as Currency,
      Number(year)
    );
  }

  @Get("home")
  home(
    @Query("workspaceId") workspaceId: string,
    @Query("currency") currency = "EUR",
    @Query("year") year = "2026",
    @Query("month") month = "2026-06"
  ) {
    return this.financeService.getExecutiveHomeSummary(
      workspaceId,
      currency as Currency,
      Number(year),
      month
    );
  }
}
