"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestUser = void 0;
var common_1 = require("@nestjs/common");
exports.RequestUser = (0, common_1.createParamDecorator)(function (_data, context) {
    var request = context.switchToHttp().getRequest();
    return request.user;
});
