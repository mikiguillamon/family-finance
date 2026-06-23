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
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";
import { Transaction, TransactionType } from "@family-finance/domain";

@Controller("transactions")
@UseGuards(FakeAuthGuard)
export class TransactionsController {
  constructor(private readonly financeService: FinanceService) {}

  @Get("summary")
  summary(
    @Query("workspaceId") workspaceId: string,
    @Query("year") year?: string,
    @Query("month") month?: string,
    @Query("categoryId") categoryId?: string,
    @Query("accountId") accountId?: string,
    @Query("search") search?: string,
    @Query("type") type?: TransactionType
  ) {
    return this.financeService.getTransactionsWorkspaceSummary({
      workspaceId,
      year: year ? Number(year) : undefined,
      month,
      categoryId,
      accountId,
      search,
      type
    });
  }

  @Get()
  list(
    @Query("workspaceId") workspaceId: string,
    @Query("year") year?: string,
    @Query("month") month?: string,
    @Query("categoryId") categoryId?: string,
    @Query("accountId") accountId?: string,
    @Query("search") search?: string,
    @Query("type") type?: TransactionType
  ) {
    return this.financeService.listTransactions({
      workspaceId,
      year: year ? Number(year) : undefined,
      month,
      categoryId,
      accountId,
      search,
      type
    });
  }

  @Post()
  create(@Body() body: Omit<Transaction, "id" | "createdAt" | "updatedAt">) {
    return this.financeService.createTransaction(body);
  }

  @Patch(":id")
  update(
    @Param("id") transactionId: string,
    @Body() body: Partial<Transaction> & { workspaceId: string }
  ) {
    return this.financeService.updateTransaction(
      body.workspaceId,
      transactionId,
      body
    );
  }

  @Post("import")
  importPreview(
    @Body()
    body: {
      workspaceId: string;
      source?: "file" | "pasted";
      filename?: string;
      contentBase64?: string;
      pastedText?: string;
    }
  ) {
    return this.financeService.previewTransactionImport(body.workspaceId, body);
  }

  @Post("import/execute")
  importExecute(
    @Body()
    body: {
      workspaceId: string;
      source?: "file" | "pasted";
      filename?: string;
      contentBase64?: string;
      pastedText?: string;
    }
  ) {
    return this.financeService.executeTransactionImport(body.workspaceId, body);
  }
}
