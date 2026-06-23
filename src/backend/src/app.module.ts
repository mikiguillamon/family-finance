import { Module } from "@nestjs/common";
import { AccountsController } from "./modules/accounts/accounts.controller";
import { AuthController } from "./modules/auth/auth.controller";
import { BudgetsController } from "./modules/budgets/budgets.controller";
import { DashboardController } from "./modules/dashboard/dashboard.controller";
import { GoalsController } from "./modules/goals/goals.controller";
import { ReportsController } from "./modules/reports/reports.controller";
import { RecurringRulesController } from "./modules/recurring-rules/recurring-rules.controller";
import { SettingsController } from "./modules/settings/settings.controller";
import { TransactionsController } from "./modules/transactions/transactions.controller";
import { TreasuryController } from "./modules/treasury/treasury.controller";
import { WorkspacesController } from "./modules/workspaces/workspaces.controller";
import { FinanceService } from "./common/finance.service";
import { env } from "./config/env";
import { GoogleSheetsFinanceRepository } from "./infrastructure/repositories/google-sheets.repository";
import { LocalJsonFinanceRepository } from "./infrastructure/repositories/local-json.repository";
import { PostgresFinanceRepository } from "./infrastructure/repositories/postgres.repository";

@Module({
  controllers: [
    AuthController,
    WorkspacesController,
    DashboardController,
    TransactionsController,
    AccountsController,
    GoalsController,
    RecurringRulesController,
    BudgetsController,
    SettingsController,
    ReportsController,
    TreasuryController
  ],
  providers: [
    FinanceService,
    {
      provide: "FinanceRepository",
      useFactory: () => {
        if (env.dataProvider === "google-sheets") {
          return new GoogleSheetsFinanceRepository();
        }

        if (env.dataProvider === "postgres") {
          return new PostgresFinanceRepository();
        }

        return new LocalJsonFinanceRepository();
      }
    },
    {
      provide: "DataProviderMode",
      useValue: env.dataProvider
    }
  ]
})
export class AppModule {}
