import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards
} from "@nestjs/common";
import { WorkspaceData } from "@family-finance/domain";
import { FakeAuthGuard } from "../../common/fake-auth.guard";
import { FinanceService } from "../../common/finance.service";

@Controller("workspaces")
@UseGuards(FakeAuthGuard)
export class WorkspacesController {
  constructor(private readonly financeService: FinanceService) {}

  @Get()
  list(@Req() request: { user: { id: string } }) {
    return this.financeService.listWorkspaces(request.user.id);
  }

  @Get(":id/backup")
  backup(@Param("id") workspaceId: string) {
    return this.financeService.getWorkspaceData(workspaceId);
  }

  @Post(":id/backup-review")
  reviewBackup(
    @Param("id") workspaceId: string,
    @Body() body: { backup: WorkspaceData }
  ) {
    return this.financeService.reviewWorkspaceBackupImport(
      workspaceId,
      body.backup
    );
  }

  @Post(":id/backup-import")
  importBackup(
    @Param("id") workspaceId: string,
    @Body() body: { backup: WorkspaceData; confirm: string }
  ) {
    if (body.confirm !== "IMPORT_WORKSPACE_BACKUP") {
      throw new BadRequestException("Confirmacion invalida");
    }
    return this.financeService.importWorkspaceBackupData(
      workspaceId,
      body.backup
    );
  }

  @Post()
  create(
    @Req() request: { user: { id: string } },
    @Body() body: { name: string }
  ) {
    return this.financeService.createWorkspace(body.name, request.user.id);
  }

  @Post(":id/invitations")
  invite(@Param("id") workspaceId: string, @Body() body: { email: string }) {
    return this.financeService.inviteMember(workspaceId, body.email);
  }
}
