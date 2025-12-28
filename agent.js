"use strict";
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
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
var google_genai_1 = require("@langchain/google-genai");
var messages_1 = require("@langchain/core/messages");
var tools_1 = require("@langchain/core/tools");
var z = require("zod");
var llm = new google_genai_1.ChatGoogleGenerativeAI({
    model: "gemini-1.5-flash", // FIXED: Changed 'modelName' to 'model'
    apiKey: process.env.GOOGLE_API_KEY,
    temperature: 0.7,
});
var searchCache = (0, tools_1.tool)(function (_a) { return __awaiter(void 0, [_a], void 0, function (_b) {
    var query = _b.query;
    return __generator(this, function (_c) {
        return [2 /*return*/, "Found 3 fragments related to \"".concat(query, "\" in your cache.")];
    });
}); }, {
    name: "search_cache",
    description: "Search the user's previously stored thoughts.",
    schema: z.object({ query: z.string() }),
});
var modelWithTools = llm.bindTools([searchCache]);
var history = [];
exports.default = {
    invoke: function (_a) {
        return __awaiter(this, arguments, void 0, function (_b) {
            var systemPrompt, response, _i, _c, toolCall, toolResult, finalReply;
            var message = _b.message;
            return __generator(this, function (_d) {
                switch (_d.label) {
                    case 0:
                        history.push(new messages_1.HumanMessage(message));
                        systemPrompt = new messages_1.SystemMessage("You are THE // CACHE.");
                        return [4 /*yield*/, modelWithTools.invoke(__spreadArray([systemPrompt], history, true))];
                    case 1:
                        response = _d.sent();
                        _d.label = 2;
                    case 2:
                        if (!(response.tool_calls && response.tool_calls.length > 0)) return [3 /*break*/, 8];
                        history.push(response);
                        _i = 0, _c = response.tool_calls;
                        _d.label = 3;
                    case 3:
                        if (!(_i < _c.length)) return [3 /*break*/, 6];
                        toolCall = _c[_i];
                        return [4 /*yield*/, searchCache.invoke(toolCall)];
                    case 4:
                        toolResult = _d.sent();
                        history.push(new messages_1.ToolMessage({
                            content: toolResult,
                            tool_call_id: toolCall.id,
                        }));
                        _d.label = 5;
                    case 5:
                        _i++;
                        return [3 /*break*/, 3];
                    case 6: return [4 /*yield*/, modelWithTools.invoke(__spreadArray([systemPrompt], history, true))];
                    case 7:
                        response = _d.sent();
                        return [3 /*break*/, 2];
                    case 8:
                        if (history.length > 20)
                            history.splice(0, 2);
                        finalReply = response.content;
                        history.push(new messages_1.AIMessage(finalReply));
                        return [2 /*return*/, finalReply];
                }
            });
        });
    },
};
