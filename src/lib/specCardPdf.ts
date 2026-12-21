export type SpecCardPdfImage={dataUrl:string;pixelWidth:number;pixelHeight:number;widthMm:number;heightMm:number;leftMm:number;topMm:number};
const pt=(mm:number)=>mm*72/25.4;
const ascii=(s:string)=>new TextEncoder().encode(s);
const join=(parts:Uint8Array[])=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out};
function jpeg(url:string){const m=url.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/);if(!m)throw Error("Expected JPEG image data");return Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0))}
function buildPdf(pages:SpecCardPdfImage[][],paperWidthMm:number,paperHeightMm:number,withCropMarks:boolean):Uint8Array{
 if(!pages.length||pages.some(p=>!p.length))throw Error("PDF must contain non-empty pages");
 const objects:Uint8Array[]=[new Uint8Array(),new Uint8Array()];let next=3;
 const info=pages.map(page=>({page,pageId:next++,contentId:next++,images:page.map(()=>next++)}));
 objects[1]=ascii("<< /Type /Catalog /Pages 2 0 R >>");
 objects[2]=ascii("<< /Type /Pages /Kids ["+info.map(x=>x.pageId+" 0 R").join(" ")+"] /Count "+info.length+" >>");
 for(const p of info){
  const commands:string[]=[];
  p.page.forEach((im,i)=>{
   if(im.pixelWidth<1||im.pixelHeight<1||im.widthMm<=0||im.heightMm<=0||im.leftMm<0||im.topMm<0||im.leftMm+im.widthMm>paperWidthMm+.01||im.topMm+im.heightMm>paperHeightMm+.01)throw Error("Invalid card dimensions");
   const w=pt(im.widthMm),h=pt(im.heightMm),x=pt(im.leftMm),y=pt(paperHeightMm-im.topMm-im.heightMm);
   commands.push("q "+w.toFixed(3)+" 0 0 "+h.toFixed(3)+" "+x.toFixed(3)+" "+y.toFixed(3)+" cm /Im"+i+" Do Q");
   if(withCropMarks){
    const len=pt(2.3),gap=pt(.45),pad=pt(2.8),x0=x,x1=x+w,y0=y,y1=y+h;
    commands.push("q 0.25 w 0.68 G");
    if(x0>=pad)commands.push((x0-gap-len).toFixed(3)+" "+y0.toFixed(3)+" m "+(x0-gap).toFixed(3)+" "+y0.toFixed(3)+" l S");
    if(x1+gap+len<=pt(paperWidthMm))commands.push((x1+gap).toFixed(3)+" "+y0.toFixed(3)+" m "+(x1+gap+len).toFixed(3)+" "+y0.toFixed(3)+" l S");
    if(y0>=pad)commands.push(x0.toFixed(3)+" "+(y0-gap-len).toFixed(3)+" m "+x0.toFixed(3)+" "+(y0-gap).toFixed(3)+" l S");
    if(y1+gap+len<=pt(paperHeightMm))commands.push(x1.toFixed(3)+" "+(y1+gap).toFixed(3)+" m "+x1.toFixed(3)+" "+(y1+gap+len).toFixed(3)+" l S");
    commands.push("Q");
   }
   const data=jpeg(im.dataUrl);
   objects[p.images[i]]=join([ascii("<< /Type /XObject /Subtype /Image /Width "+im.pixelWidth+" /Height "+im.pixelHeight+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+data.length+" >>\nstream\n"),data,ascii("\nendstream")]);
  });
  const content=ascii(commands.join("\n"));
  objects[p.contentId]=join([ascii("<< /Length "+content.length+" >>\nstream\n"),content,ascii("\nendstream")]);
  objects[p.pageId]=ascii("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+pt(paperWidthMm).toFixed(3)+" "+pt(paperHeightMm).toFixed(3)+"] /Resources << /XObject << "+p.images.map((id,i)=>"/Im"+i+" "+id+" 0 R").join(" ")+" >> >> /Contents "+p.contentId+" 0 R >>");
 }
 const chunks:Uint8Array[]=[ascii("%PDF-1.4\n%QF01\n")],offsets=[0];let len=chunks[0].length;
 for(let i=1;i<objects.length;i++){offsets[i]=len;const b=join([ascii(i+" 0 obj\n"),objects[i],ascii("\nendobj\n")]);chunks.push(b);len+=b.length}
 const xref=len;let table="xref\n0 "+objects.length+"\n0000000000 65535 f \n";
 for(let i=1;i<objects.length;i++)table+=String(offsets[i]).padStart(10,"0")+" 00000 n \n";
 chunks.push(ascii(table+"trailer\n<< /Size "+objects.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF"));return join(chunks)
}
export function buildA4ImagePdf(pages:SpecCardPdfImage[][]):Uint8Array{return buildPdf(pages,210,297,true)}
export function buildTicketImagePdf(ticket:SpecCardPdfImage):Uint8Array{return buildPdf([[{...ticket,leftMm:0,topMm:0}]],ticket.widthMm,ticket.heightMm,false)}
export function downloadPdf(bytes:Uint8Array,filename:string){const url=URL.createObjectURL(new Blob([bytes.slice().buffer as ArrayBuffer],{type:"application/pdf"}));const a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

export function buildA4ReportPdf(pages:SpecCardPdfImage[][]):Uint8Array{return buildPdf(pages,210,297,false)}

export function buildA4LandscapeReportPdf(pages:SpecCardPdfImage[][]):Uint8Array{return buildPdf(pages,297,210,false)}
