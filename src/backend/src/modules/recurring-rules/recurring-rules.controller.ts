import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { RecurringRule } from "@family-finance/domain";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";

@Controller("recurring-rules")
@UseGuards(FakeAuthGuard)
export class RecurringRulesController {
  constructor(private readonly financeService: FinanceService) {}

  @Get()
  list(@Query("workspaceId") workspaceId: string) {
    return this.financeService.listRecurringRules(workspaceId);
  }

  @Post()
  create(@Body() body: Omit<RecurringRule, "id">) {
    return this.financeService.createRecurringRule(body);
  }

  @Post("execute")
  execute(@Body() body: { workspaceId: string; month: string }) {
    return this.financeService.executeRecurringRules(
      body.workspaceId,
      body.month
    );
  }
}
