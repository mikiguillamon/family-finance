import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { Category } from "@family-finance/domain";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";
import { RequestUser } from "../../common/request-user.decorator";

@Controller("settings")
@UseGuards(FakeAuthGuard)
export class SettingsController {
  constructor(private readonly financeService: FinanceService) {}

  @Get("categories")
  categories(@Query("workspaceId") workspaceId: string) {
    return this.financeService.listCategories(workspaceId);
  }

  @Post("categories")
  createCategory(
    @Body()
    body: {
      workspaceId: string;
      name: string;
      kind: Category["kind"];
    }
  ) {
    return this.financeService.createCategory(body);
  }

  @Get("currencies")
  currencies() {
    return ["EUR", "USD", "ARS"];
  }

  @Post("bootstrap/google-sheets-to-postgres")
  bootstrapGoogleSheetsToPostgres(
    @RequestUser() user: { id: string },
    @Body() body: { workspaceId?: string }
  ) {
    return this.financeService.bootstrapPostgresFromGoogleSheets(
      user.id,
      body.workspaceId
    );
  }

  @Get("provider-status")
  providerStatus() {
    return this.financeService.getProviderStatus();
  }
}
