import {test} from "node:test";
import assert from "node:assert/strict";
import {resolveOperationsDb} from "../../functions/_lib/operations-db";
const prod={prepare(){}}, preview={prepare(){}};
test("operational storage selects only explicit environment",()=>{
 assert.equal(resolveOperationsDb({DIGIPLUS_PRODUCTION_ENABLED:"true",DIGIPLUS_OPERATIONS_DB:prod,DIGIPLUS_PREVIEW_DB:preview}),prod);
 assert.equal(resolveOperationsDb({DIGIPLUS_PRODUCTION_ENABLED:"false",DIGIPLUS_OPERATIONS_DB:prod,DIGIPLUS_PREVIEW_DB:preview}),preview);
});
test("operational storage fails closed without selected binding or explicit mode",()=>{
 assert.equal(resolveOperationsDb({DIGIPLUS_PRODUCTION_ENABLED:"true",DIGIPLUS_PREVIEW_DB:preview}),null);
 assert.equal(resolveOperationsDb({DIGIPLUS_PRODUCTION_ENABLED:"false",DIGIPLUS_OPERATIONS_DB:prod}),null);
 assert.equal(resolveOperationsDb({DIGIPLUS_PREVIEW_DB:preview}),null);
 assert.equal(resolveOperationsDb({DIGIPLUS_PRODUCTION_ENABLED:"true",DIGIPLUS_OPERATIONS_DB:{}}),null);
 assert.equal(resolveOperationsDb({DIGIPLUS_PRODUCTION_ENABLED:"false",DIGIPLUS_OPERATIONS_DB:prod,DIGIPLUS_PREVIEW_DB:prod}),null);
});
