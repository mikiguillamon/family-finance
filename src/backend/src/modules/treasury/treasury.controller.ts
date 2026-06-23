import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards
} from "@nestjs/common";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";

@Controller("treasury")
@UseGuards(FakeAuthGuard)
export class TreasuryController {
  constructor(private readonly financeService: FinanceService) {}

  @Get("summary")
  async getSummary(
    @Query("workspaceId") workspaceId: string,
    @Query("month") month?: string
  ) {
    return this.financeService.getTreasurySummary(workspaceId, month);
  }

  @Get("accounts/:id/ledger")
  async getAccountLedger(
    @Param("id") accountId: string,
    @Query("workspaceId") workspaceId: string,
    @Query("month") month?: string
  ) {
    return this.financeService.getAccountLedgerView(
      workspaceId,
      accountId,
      month
    );
  }

  @Get("accounts/:id/adjustments")
  async listAccountAdjustments(
    @Param("id") accountId: string,
    @Query("workspaceId") workspaceId: string
  ) {
    return this.financeService.getAccountBalanceSnapshot(
      workspaceId,
      accountId
    );
  }

  @Post("accounts/:id/opening-balance")
  async updateOpeningBalance(
    @Param("id") accountId: string,
    @Body()
    body: {
      workspaceId: string;
      openingBalance: number;
      openingBalanceDate: string;
      month?: string;
    }
  ) {
    const account = await this.financeService.updateAccountOpeningBalance(
      body.workspaceId,
      accountId,
      body.openingBalance,
      body.openingBalanceDate
    );
    const snapshot = await this.financeService.getAccountBalanceSnapshot(
      body.workspaceId,
      accountId
    );
    const ledger = await this.financeService.getAccountLedgerView(
      body.workspaceId,
      accountId,
      body.month
    );
    const summary = await this.financeService.getTreasurySummary(
      body.workspaceId,
      body.month
    );
    return { account, snapshot, ledger, summary };
  }

  @Post("accounts/:id/adjustments")
  async createAccountAdjustment(
    @Param("id") accountId: string,
    @Body()
    body: {
      workspaceId: string;
      date: string;
      amount: number;
      reason: string;
      notes?: string;
      month?: string;
    }
  ) {
    const adjustment = await this.financeService.createAccountAdjustment({
      workspaceId: body.workspaceId,
      accountId,
      date: body.date,
      amount: body.amount,
      reason: body.reason,
      notes: body.notes
    });
    const snapshot = await this.financeService.getAccountBalanceSnapshot(
      body.workspaceId,
      accountId
    );
    const ledger = await this.financeService.getAccountLedgerView(
      body.workspaceId,
      accountId,
      body.month
    );
    const summary = await this.financeService.getTreasurySummary(
      body.workspaceId,
      body.month
    );
    return { adjustment, snapshot, ledger, summary };
  }
}
