import test from "node:test";
import assert from "node:assert/strict";
import { canReadAccessLog, canSubmitAccessLogEvent } from "./accessLogPolicy";

test("Access Log V3 read is Admin-only",()=>{
 assert.equal(canReadAccessLog("Admin"),true);
 assert.equal(canReadAccessLog("Staff"),false);
 assert.equal(canReadAccessLog("PIC"),false);
});
test("Access Log V3 events are scoped to the signed-in identity",()=>{
 assert.equal(canSubmitAccessLogEvent("22008089","22008089"),true);
 assert.equal(canSubmitAccessLogEvent("22008089","99123456"),false);
 assert.equal(canSubmitAccessLogEvent("22008089",undefined),true);
 assert.equal(canSubmitAccessLogEvent(undefined,"22008089"),false);
});
