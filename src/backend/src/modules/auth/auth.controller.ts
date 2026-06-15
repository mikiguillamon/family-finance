import { Controller, Post, Req, UseGuards } from "@nestjs/common";
import { FinanceService } from "../../common/finance.service";
import { FakeAuthGuard } from "../../common/fake-auth.guard";

@Controller("auth")
@UseGuards(FakeAuthGuard)
export class AuthController {
  constructor(private readonly financeService: FinanceService) {}

  @Post("session")
  session(@Req() request: { user: { id: string } }) {
    return this.financeService.getSession(request.user.id);
  }
}
