import test from "node:test";
import assert from "node:assert/strict";
import { buildA4ImagePdf } from "./specCardPdf";

const pixel="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABAf/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPxB//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPxB//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxB//9k=";
test("builds an A4 PDF with a 10 cm card positioned in millimeters",()=>{
 const bytes=buildA4ImagePdf([[{dataUrl:pixel,pixelWidth:1,pixelHeight:1,widthMm:100,heightMm:100,leftMm:5,topMm:48.5}]]);
 const value=new TextDecoder().decode(bytes);
 assert.equal(value.slice(0,8),"%PDF-1.4");
 assert.match(value,/MediaBox \[0 0 595\.276 841\.890\]/);
 assert.match(value,/283\.465 0 0 283\.465/);
 assert.match(value,/\/Subtype \/Image/);
 assert.match(value,/%%EOF/);
});
test("rejects a 15×12 cm card positioned outside the A4 printable area",()=>{
 assert.throws(()=>buildA4ImagePdf([[{dataUrl:pixel,pixelWidth:1,pixelHeight:1,widthMm:150,heightMm:120,leftMm:70,topMm:10}]]),/Invalid card dimensions/);
});
