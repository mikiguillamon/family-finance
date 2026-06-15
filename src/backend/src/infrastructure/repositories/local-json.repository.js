"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __setFunctionName = (this && this.__setFunctionName) || function (f, name, prefix) {
    if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
    return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LocalJsonFinanceRepository = void 0;
var common_1 = require("@nestjs/common");
var node_fs_1 = require("node:fs");
var node_crypto_1 = require("node:crypto");
var env_1 = require("../../config/env");
var LocalJsonFinanceRepository = function () {
    var _classDecorators = [(0, common_1.Injectable)()];
    var _classDescriptor;
    var _classExtraInitializers = [];
    var _classThis;
    var LocalJsonFinanceRepository = _classThis = /** @class */ (function () {
        function LocalJsonFinanceRepository_1() {
            this.cache = null;
        }
        LocalJsonFinanceRepository_1.prototype.load = function () {
            return __awaiter(this, void 0, void 0, function () {
                var file;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            if (this.cache)
                                return [2 /*return*/, this.cache];
                            return [4 /*yield*/, node_fs_1.promises.readFile(env_1.env.dataFile, "utf8")];
                        case 1:
                            file = _a.sent();
                            this.cache = JSON.parse(file);
                            return [2 /*return*/, this.cache];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.save = function (data) {
            return __awaiter(this, void 0, void 0, function () {
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0:
                            this.cache = data;
                            return [4 /*yield*/, node_fs_1.promises.writeFile(env_1.env.dataFile, JSON.stringify(data, null, 2), "utf8")];
                        case 1:
                            _a.sent();
                            return [2 /*return*/];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.getSession = function (userId) {
            return __awaiter(this, void 0, void 0, function () {
                var data, user, memberships, workspaces;
                var _a;
                return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _b.sent();
                            user = data.users.find(function (item) { return item.id === userId; }) || data.users[0];
                            memberships = data.memberships.filter(function (item) { return item.userId === user.id; });
                            workspaces = data.workspaces.filter(function (workspace) {
                                return memberships.some(function (membership) { return membership.workspaceId === workspace.id; });
                            });
                            return [2 /*return*/, {
                                    user: user,
                                    memberships: memberships,
                                    workspaces: workspaces,
                                    activeWorkspaceId: ((_a = workspaces[0]) === null || _a === void 0 ? void 0 : _a.id) || ""
                                }];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.listWorkspaces = function (userId) {
            return __awaiter(this, void 0, void 0, function () {
                var session;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.getSession(userId)];
                        case 1:
                            session = _a.sent();
                            return [2 /*return*/, session.workspaces];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.createWorkspace = function (name, ownerUserId) {
            return __awaiter(this, void 0, void 0, function () {
                var data, workspace;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            workspace = {
                                id: (0, node_crypto_1.randomUUID)(),
                                name: name,
                                slug: name.toLowerCase().replace(/\s+/g, "-"),
                                baseCurrency: "EUR",
                                timezone: "Europe/Madrid"
                            };
                            data.workspaces.push(workspace);
                            data.memberships.push({
                                id: (0, node_crypto_1.randomUUID)(),
                                workspaceId: workspace.id,
                                userId: ownerUserId,
                                role: "owner"
                            });
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, workspace];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.inviteMember = function (workspaceId, email) {
            return __awaiter(this, void 0, void 0, function () {
                var data, invitation;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            invitation = {
                                id: (0, node_crypto_1.randomUUID)(),
                                workspaceId: workspaceId,
                                email: email,
                                role: "member",
                                status: "pending",
                                createdAt: new Date().toISOString()
                            };
                            data.invitations.push(invitation);
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, invitation];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.listCategories = function (workspaceId) {
            return __awaiter(this, void 0, void 0, function () {
                var data;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            return [2 /*return*/, data.categories.filter(function (item) { return item.workspaceId === workspaceId; })];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.listAccounts = function (workspaceId) {
            return __awaiter(this, void 0, void 0, function () {
                var data;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            return [2 /*return*/, data.accounts.filter(function (item) { return item.workspaceId === workspaceId; })];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.updateAccount = function (workspaceId, accountId, patch) {
            return __awaiter(this, void 0, void 0, function () {
                var data, account;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            account = data.accounts.find(function (item) { return item.workspaceId === workspaceId && item.id === accountId; });
                            if (!account)
                                throw new common_1.NotFoundException("Cuenta no encontrada");
                            Object.assign(account, patch);
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, account];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.listTransactions = function (filter) {
            return __awaiter(this, void 0, void 0, function () {
                var data;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            return [2 /*return*/, data.transactions
                                    .filter(function (transaction) { return transaction.workspaceId === filter.workspaceId; })
                                    .filter(function (transaction) { return (filter.year ? new Date(transaction.date).getFullYear() === filter.year : true); })
                                    .filter(function (transaction) { return (filter.month ? transaction.date.startsWith(filter.month) : true); })
                                    .filter(function (transaction) { return (filter.type ? transaction.type === filter.type : true); })
                                    .filter(function (transaction) { return (filter.categoryId ? transaction.categoryId === filter.categoryId : true); })
                                    .sort(function (left, right) { return right.date.localeCompare(left.date); })];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.createTransaction = function (input) {
            return __awaiter(this, void 0, void 0, function () {
                var data, transaction;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            transaction = __assign(__assign({}, input), { id: (0, node_crypto_1.randomUUID)(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
                            data.transactions.push(transaction);
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, transaction];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.updateTransaction = function (workspaceId, transactionId, patch) {
            return __awaiter(this, void 0, void 0, function () {
                var data, transaction;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            transaction = data.transactions.find(function (item) { return item.workspaceId === workspaceId && item.id === transactionId; });
                            if (!transaction)
                                throw new common_1.NotFoundException("Movimiento no encontrado");
                            Object.assign(transaction, patch, { updatedAt: new Date().toISOString() });
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, transaction];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.listGoals = function (workspaceId) {
            return __awaiter(this, void 0, void 0, function () {
                var data;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            return [2 /*return*/, data.goals.filter(function (item) { return item.workspaceId === workspaceId; })];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.createGoal = function (input) {
            return __awaiter(this, void 0, void 0, function () {
                var data, goal;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            goal = __assign(__assign({}, input), { id: (0, node_crypto_1.randomUUID)() });
                            data.goals.push(goal);
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, goal];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.updateGoal = function (workspaceId, goalId, patch) {
            return __awaiter(this, void 0, void 0, function () {
                var data, goal;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            goal = data.goals.find(function (item) { return item.workspaceId === workspaceId && item.id === goalId; });
                            if (!goal)
                                throw new common_1.NotFoundException("Meta no encontrada");
                            Object.assign(goal, patch);
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, goal];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.addGoalContribution = function (input) {
            return __awaiter(this, void 0, void 0, function () {
                var data, contribution, goal;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            contribution = __assign(__assign({}, input), { id: (0, node_crypto_1.randomUUID)(), createdAt: new Date().toISOString() });
                            data.goalContributions.push(contribution);
                            goal = data.goals.find(function (item) { return item.id === input.goalId && item.workspaceId === input.workspaceId; });
                            if (goal) {
                                goal.currentAmount += input.amount;
                            }
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, contribution];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.applyGoalDistribution = function (workspaceId, month, currency, totalAmount, percentages) {
            return __awaiter(this, void 0, void 0, function () {
                var data, goals, contributions;
                var _a;
                return __generator(this, function (_b) {
                    switch (_b.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _b.sent();
                            goals = data.goals.filter(function (goal) { return goal.workspaceId === workspaceId && goal.currency === currency; });
                            contributions = [];
                            goals.forEach(function (goal) {
                                var pct = percentages[goal.id] || 0;
                                var amount = Math.round((totalAmount * pct) / 100);
                                if (!amount)
                                    return;
                                goal.currentAmount += amount;
                                contributions.push({
                                    id: (0, node_crypto_1.randomUUID)(),
                                    goalId: goal.id,
                                    workspaceId: workspaceId,
                                    month: month,
                                    amount: amount,
                                    createdAt: new Date().toISOString()
                                });
                            });
                            (_a = data.goalContributions).push.apply(_a, contributions);
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _b.sent();
                            return [2 /*return*/, contributions];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.listBudgets = function (workspaceId, month) {
            return __awaiter(this, void 0, void 0, function () {
                var data;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            return [2 /*return*/, data.budgets.filter(function (item) { return item.workspaceId === workspaceId && (month ? item.month === month : true); })];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.upsertBudget = function (input) {
            return __awaiter(this, void 0, void 0, function () {
                var data, existing, budget;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            if (!input.id) return [3 /*break*/, 3];
                            existing = data.budgets.find(function (item) { return item.id === input.id && item.workspaceId === input.workspaceId; });
                            if (!existing)
                                throw new common_1.NotFoundException("Presupuesto no encontrado");
                            Object.assign(existing, input);
                            return [4 /*yield*/, this.save(data)];
                        case 2:
                            _a.sent();
                            return [2 /*return*/, existing];
                        case 3:
                            budget = __assign(__assign({}, input), { id: (0, node_crypto_1.randomUUID)() });
                            data.budgets.push(budget);
                            return [4 /*yield*/, this.save(data)];
                        case 4:
                            _a.sent();
                            return [2 /*return*/, budget];
                    }
                });
            });
        };
        LocalJsonFinanceRepository_1.prototype.getWorkspaceData = function (workspaceId) {
            return __awaiter(this, void 0, void 0, function () {
                var data;
                return __generator(this, function (_a) {
                    switch (_a.label) {
                        case 0: return [4 /*yield*/, this.load()];
                        case 1:
                            data = _a.sent();
                            return [2 /*return*/, __assign(__assign({}, data), { memberships: data.memberships.filter(function (item) { return item.workspaceId === workspaceId; }), workspaces: data.workspaces.filter(function (item) { return item.id === workspaceId; }), invitations: data.invitations.filter(function (item) { return item.workspaceId === workspaceId; }), categories: data.categories.filter(function (item) { return item.workspaceId === workspaceId; }), accounts: data.accounts.filter(function (item) { return item.workspaceId === workspaceId; }), transactions: data.transactions.filter(function (item) { return item.workspaceId === workspaceId; }), goals: data.goals.filter(function (item) { return item.workspaceId === workspaceId; }), goalContributions: data.goalContributions.filter(function (item) { return item.workspaceId === workspaceId; }), budgets: data.budgets.filter(function (item) { return item.workspaceId === workspaceId; }), recurringRules: data.recurringRules.filter(function (item) { return item.workspaceId === workspaceId; }), snapshots: data.snapshots.filter(function (item) { return item.workspaceId === workspaceId; }), imports: data.imports.filter(function (item) { return item.workspaceId === workspaceId; }), auditLog: data.auditLog.filter(function (item) { return item.workspaceId === workspaceId; }) })];
                    }
                });
            });
        };
        return LocalJsonFinanceRepository_1;
    }());
    __setFunctionName(_classThis, "LocalJsonFinanceRepository");
    (function () {
        var _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        LocalJsonFinanceRepository = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return LocalJsonFinanceRepository = _classThis;
}();
exports.LocalJsonFinanceRepository = LocalJsonFinanceRepository;
