import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { Budget } from "@family-finance/domain";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";

@Controller("budgets")
@UseGuards(FakeAuthGuard)
export class BudgetsController {
  constructor(private readonly financeService: FinanceService) {}

  @Get()
  list(
    @Query("workspaceId") workspaceId: string,
    @Query("month") month?: string
  ) {
    return this.financeService.listBudgets(workspaceId, month);
  }

  @Get("planning-summary")
  planningSummary(
    @Query("workspaceId") workspaceId: string,
    @Query("month") month: string
  ) {
    return this.financeService.getPlanningSummary(workspaceId, month);
  }

  @Post()
  upsert(@Body() body: Omit<Budget, "id"> & { id?: string }) {
    return this.financeService.upsertBudget(body);
  }
}
