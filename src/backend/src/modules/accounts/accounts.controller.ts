import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards
} from "@nestjs/common";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";

@Controller("accounts")
@UseGuards(FakeAuthGuard)
export class AccountsController {
  constructor(private readonly financeService: FinanceService) {}

  @Get()
  list(@Query("workspaceId") workspaceId: string) {
    return this.financeService.listAccounts(workspaceId);
  }

  @Patch(":id")
  update(
    @Param("id") accountId: string,
    @Body() body: Record<string, unknown> & { workspaceId: string }
  ) {
    return this.financeService.updateAccount(body.workspaceId, accountId, body);
  }
}
