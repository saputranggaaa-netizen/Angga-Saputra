import test from "node:test";
import assert from "node:assert/strict";
import { canManageBlackbook } from "./blackbookPolicy";

test("Blackbook is readable and writable by Store Leader/Admin role only",()=>{
 assert.equal(canManageBlackbook("Admin"),true);
 assert.equal(canManageBlackbook("Staff"),false);
 assert.equal(canManageBlackbook("PIC"),false);
 assert.equal(canManageBlackbook(null),false);
});
