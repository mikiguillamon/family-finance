import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { Currency, Goal, GoalContribution } from "@family-finance/domain";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";

@Controller("goals")
@UseGuards(FakeAuthGuard)
export class GoalsController {
  constructor(private readonly financeService: FinanceService) {}

  @Get()
  list(@Query("workspaceId") workspaceId: string) {
    return this.financeService.listGoals(workspaceId);
  }

  @Get("contributions")
  listContributions(@Query("workspaceId") workspaceId: string) {
    return this.financeService.listGoalContributions(workspaceId);
  }

  @Post()
  create(@Body() body: Omit<Goal, "id">) {
    return this.financeService.createGoal(body);
  }

  @Patch(":id")
  update(
    @Param("id") goalId: string,
    @Body() body: Partial<Goal> & { workspaceId: string }
  ) {
    return this.financeService.updateGoal(body.workspaceId, goalId, body);
  }

  @Post(":id/contributions")
  contribute(
    @Param("id") goalId: string,
    @Body()
    body: Omit<GoalContribution, "id" | "createdAt" | "goalId"> & {
      goalId?: string;
    }
  ) {
    return this.financeService.addGoalContribution({ ...body, goalId });
  }

  @Post("distributions/monthly")
  distribute(
    @Body()
    body: {
      workspaceId: string;
      month: string;
      currency: Currency;
      totalAmount: number;
      percentages: Record<string, number>;
    }
  ) {
    return this.financeService.applyGoalDistribution(
      body.workspaceId,
      body.month,
      body.currency,
      body.totalAmount,
      body.percentages
    );
  }
}
