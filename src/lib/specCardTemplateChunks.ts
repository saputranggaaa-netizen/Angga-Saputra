export const SPEC_CARD_PDF_CHUNK_CHARS=48*1024;

export function splitSpecCardPdfBase64(value:string):string[]{
 if(!value||value.length%4!==0)throw new Error("Invalid base64 PDF payload");
 const chunks:string[]=[];
 for(let offset=0;offset<value.length;offset+=SPEC_CARD_PDF_CHUNK_CHARS){
  chunks.push(value.slice(offset,offset+SPEC_CARD_PDF_CHUNK_CHARS));
 }
 if(chunks.some(chunk=>chunk.length>SPEC_CARD_PDF_CHUNK_CHARS||chunk.length%4!==0))throw new Error("Invalid PDF chunk boundary");
 return chunks;
}

export function joinSpecCardPdfChunks(chunks:Array<{index:number;base64:string}>,expectedBase64Length?:number):string{
 if(!chunks.length)throw new Error("No PDF chunks");
 const ordered=[...chunks].sort((a,b)=>a.index-b.index);
 for(let i=0;i<ordered.length;i++){
  if(ordered[i].index!==i||!ordered[i].base64||ordered[i].base64.length>SPEC_CARD_PDF_CHUNK_CHARS)throw new Error("PDF chunks are incomplete");
 }
 const joined=ordered.map(chunk=>chunk.base64).join("");
 if(expectedBase64Length!==undefined&&joined.length!==expectedBase64Length)throw new Error("PDF chunk length mismatch");
 return joined;
}
