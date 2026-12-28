"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.fmt = exports.planetColor = exports.badgeLabel = exports.badgeColor = exports.space = exports.radius = exports.font = exports.colors = exports.tokens = void 0;
__exportStar(require("./session"), exports);
__exportStar(require("./legal"), exports);
__exportStar(require("./errors"), exports);
__exportStar(require("./types"), exports);
__exportStar(require("./api"), exports);
__exportStar(require("./account"), exports);
__exportStar(require("./account-form"), exports);
__exportStar(require("./school"), exports);
__exportStar(require("./sound"), exports);
__exportStar(require("./pitch"), exports);
__exportStar(require("./ear-training"), exports);
__exportStar(require("./questions"), exports);
__exportStar(require("./video"), exports);
__exportStar(require("./exam"), exports);
__exportStar(require("./narration"), exports);
__exportStar(require("./visual"), exports);
__exportStar(require("./sheet"), exports);
__exportStar(require("./sheet-sim"), exports);
__exportStar(require("./board"), exports);
__exportStar(require("./svg-defs"), exports);
__exportStar(require("./activity"), exports);
__exportStar(require("./school-games"), exports);
__exportStar(require("./lesson-media"), exports);
__exportStar(require("./scene"), exports);
exports.tokens = __importStar(require("./tokens"));
var tokens_1 = require("./tokens");
Object.defineProperty(exports, "colors", { enumerable: true, get: function () { return tokens_1.colors; } });
Object.defineProperty(exports, "font", { enumerable: true, get: function () { return tokens_1.font; } });
Object.defineProperty(exports, "radius", { enumerable: true, get: function () { return tokens_1.radius; } });
Object.defineProperty(exports, "space", { enumerable: true, get: function () { return tokens_1.space; } });
Object.defineProperty(exports, "badgeColor", { enumerable: true, get: function () { return tokens_1.badgeColor; } });
Object.defineProperty(exports, "badgeLabel", { enumerable: true, get: function () { return tokens_1.badgeLabel; } });
Object.defineProperty(exports, "planetColor", { enumerable: true, get: function () { return tokens_1.planetColor; } });
exports.fmt = __importStar(require("./format"));
__exportStar(require("./art"), exports);
__exportStar(require("./slide-visual"), exports);
__exportStar(require("./series"), exports);
