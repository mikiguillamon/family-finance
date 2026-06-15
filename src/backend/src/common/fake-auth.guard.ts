import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";

@Injectable()
export class FakeAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    request.user = {
      id: request.headers["x-user-id"] || "usr_chufi",
      email: "chufi@example.com"
    };
    return true;
  }
}
