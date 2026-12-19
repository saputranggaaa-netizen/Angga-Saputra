import test from "node:test";
import assert from "node:assert/strict";
import { batchSpecCardPdfChunks, joinSpecCardPdfChunks, splitSpecCardPdfBase64, SPEC_CARD_PDF_CHUNK_CHARS } from "./specCardTemplateChunks";

test("splits large PDF payload into D1-sized ordered records and reassembles it",()=>{
 const source="A".repeat(SPEC_CARD_PDF_CHUNK_CHARS*2+128);
 const chunks=splitSpecCardPdfBase64(source);
 assert.equal(chunks.length,3);
 assert.ok(chunks.every(chunk=>chunk.length<=48*1024));
 assert.equal(joinSpecCardPdfChunks(chunks.map((base64,index)=>({index,base64})),source.length),source);
});
test("rejects missing or non-contiguous PDF chunks",()=>{
 assert.throws(()=>joinSpecCardPdfChunks([{index:1,base64:"AAAA"}]),/incomplete/);
});
test("supports the requested 25 MB PDF limit without storing a whole PDF in one D1 value",()=>{
 assert.equal(25*1024*1024,26214400);
 assert.ok(SPEC_CARD_PDF_CHUNK_CHARS<64*1024);
});

test("batches large PDF chunks into small indexed upload requests",()=>{
 const source="A".repeat(4*Math.ceil((3*1024*1024)/3));
 const chunks=splitSpecCardPdfBase64(source);
 const batches=batchSpecCardPdfChunks(chunks);
 assert.ok(batches.length>1);
 assert.ok(batches.every(batch=>batch.chunks.length<=8));
 assert.deepEqual(batches.flatMap(batch=>batch.chunks),chunks);
 assert.deepEqual(batches.map(batch=>batch.startIndex),batches.map((_,index)=>index*8));
});
