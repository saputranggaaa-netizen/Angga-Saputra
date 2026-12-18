import React,{useState} from 'react'
import { buildA4ImagePdf, downloadPdf } from '../lib/specCardPdf'
// @ts-ignore Vite asset URL for local PDF.js worker
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
type CatalogProduct={article:string;name:string;brand:string;price:number|null;stock:number|null}
type Card={text:string;image:string;brand:string;w:number;label:string;imageWidth:number;imageHeight:number}

export default function SpecCardStudio({role,isDark}:{role:string;isDark:boolean}){
 const [cards,set]=useState<Card[]>([]),[chosen,select]=useState<number[]>([])
 const [brand,filter]=useState(''),[q,search]=useState(''),[status,msg]=useState('')
 const [busy,wait]=useState(false),[margin,change]=useState(5)
 const [catalog,setCatalog]=useState<CatalogProduct[]>([]),[catalogStatus,setCatalogStatus]=useState('Harga belum dimuat')
 const [matches,setMatches]=useState<Record<number,string>>({})
 async function refreshCatalog(){
  setCatalog([]);setMatches({});setCatalogStatus('Memuat katalog…')
  try{const r=await fetch('/api/price-catalog-sheet',{cache:'no-store',credentials:'same-origin'});const d=await r.json();if(!r.ok||!Array.isArray(d.products))throw Error();const items=d.products.filter((p:any)=>typeof p.article==='string'&&p.article.trim()&&typeof p.name==='string'&&typeof p.brand==='string');setCatalog(items);setCatalogStatus(items.length+' produk · pilih SAP yang sesuai untuk verifikasi harga')}catch{setCatalogStatus('Katalog tidak tersedia · Need Review')}
 }
 const candidates=(card:Card)=>catalog.filter(p=>{const normalize=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();return normalize(p.brand)===normalize(card.brand)|| (card.brand==='Redmi'&&/xiaomi/i.test(p.brand))}).filter(p=>typeof p.price==='number'&&Number.isFinite(p.price)&&p.price>0)
 const verified=(i:number)=>{const rows=candidates(cards[i]).filter(p=>p.article===matches[i]);return rows.length===1?rows[0]:null}
 if(role!=='Admin')return <p>Galeri menunggu publikasi template terverifikasi.</p>
 async function load(files:File[]){
  if(!files.length||busy)return
  wait(true);msg('Membaca PDF…')
  try{
   if(files.length>4||files.some(f=>f.size>15e6))throw Error()
   const pdf=await import('pdfjs-dist')
   pdf.GlobalWorkerOptions.workerSrc=workerUrl
   const result:Card[]=[]
   for(const file of files){
    const options={data:await file.arrayBuffer(),isEvalSupported:false,stopAtErrors:true,maxImageSize:24_000_000}
    const task=pdf.getDocument(options)
    const timer=setTimeout(()=>{void task.destroy()},45000)
    try{
     const doc=await task.promise
     if(doc.numPages+result.length>64)throw Error()
     for(let i=1;i<=doc.numPages;i++){
      const p=await doc.getPage(i),v=p.getViewport({scale:1})
      const w=Math.round(v.width*25.4/72),h=Math.round(v.height*25.4/72)
      if(!((w===100&&h===100)||(w===150&&h===120)))throw Error()
      const text=(await p.getTextContent()).items.map(t=>'str'in t?t.str:'').join(' ').slice(0,3000)
      const canvas=document.createElement('canvas'),viewport=p.getViewport({scale:480/v.width})
      canvas.width=480;canvas.height=Math.ceil(viewport.height)
      await p.render({canvas,canvasContext:canvas.getContext('2d')!,viewport}).promise
      const brand=/redmi/i.test(text)?'Redmi':/xiaomi/i.test(text)?'Xiaomi':/oppo|reno|find x/i.test(text)?'OPPO':/motorola|razr|moto /i.test(text)?'Motorola':'Need Review'
      result.push({text,w,image:canvas.toDataURL('image/jpeg',.92),brand,label:file.name+' · '+i,imageWidth:canvas.width,imageHeight:canvas.height})
      p.cleanup()
     }
    }finally{clearTimeout(timer);await task.destroy()}
   }
   set(result);select([]);setMatches({});filter('');search('');msg(result.length+' kartu lokal · Need Review')
  }catch{msg('PDF gagal diproses. Pilih maksimal 4 PDF ukuran 10×10 atau 15×12 cm, total 64 halaman.')}
  finally{wait(false)}
 }
 const ids=cards.map((_,i)=>i).filter(i=>(!brand||cards[i].brand===brand)&&cards[i].text.toLowerCase().includes(q.toLowerCase()))
 const sheets:number[][]=[]
 for(const width of [100,150]){
  const group=chosen.filter(i=>cards[i].w===width)
  const capacity=width===100&&margin<=5?4:2
  for(let i=0;i<group.length;i+=capacity)sheets.push(group.slice(i,i+capacity))
 }
 const pricesVerified=chosen.length>0&&chosen.every(i=>verified(i))
 async function exportPdf(){
  if(!pricesVerified||busy)return
  wait(true);msg('Membuat PDF A4…')
  try{
   const pages=await Promise.all(sheets.map(async sheet=>{
    const cols=cards[sheet[0]].w===100&&margin<=5?2:1
    return Promise.all(sheet.map(async(id,j)=>{
     const card=cards[id],product=verified(id)!
     const image=new Image();image.src=card.image;await image.decode()
     const canvas=document.createElement('canvas');canvas.width=card.imageWidth;canvas.height=card.imageHeight
     const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable')
     ctx.drawImage(image,0,0)
     const band=Math.max(72,Math.round(canvas.height*.2)),y=canvas.height-band
     ctx.fillStyle='rgba(255,255,255,.96)';ctx.fillRect(0,y,canvas.width,band)
     ctx.fillStyle='#102a43';ctx.font='bold 19px Arial';ctx.fillText(product.name.slice(0,44),12,y+23,canvas.width-24)
     ctx.font='bold 18px Arial';ctx.fillText('Rp '+product.price!.toLocaleString('id-ID'),12,y+47,canvas.width-24)
     ctx.font='14px Arial';ctx.fillText(product.article+' · SOH '+(product.stock??'N/A'),12,y+67,canvas.width-24)
     const w=card.w,h=w===100?100:120
     return {dataUrl:canvas.toDataURL('image/jpeg',.94),pixelWidth:canvas.width,pixelHeight:canvas.height,widthMm:w,heightMm:h,leftMm:(210-cols*w)/2+(j%cols)*w,topMm:(297-2*h)/2+Math.floor(j/cols)*h}
    }))
   }))
   downloadPdf(buildA4ImagePdf(pages),'QF01-Smart-Spec-Card-'+new Date().toISOString().slice(0,10)+'.pdf')
   msg(chosen.length+' kartu diekspor · A4 · skala 100%')
  }catch{msg('PDF tidak dapat dibuat. Periksa template dan harga yang sudah diverifikasi.')}
  finally{wait(false)}
 }
 return <section className={'p-5 rounded-xl space-y-4 '+(isDark?'bg-slate-900 text-white':'bg-white text-slate-900')}>
  <h2 className="font-bold">Template Manager · Preview lokal</h2>
  <input type="file" multiple accept="application/pdf" disabled={busy} onChange={e=>{void load(Array.from(e.target.files||[]));e.target.value=''}}/>
  <p role="status">{status}</p>
  <button type="button" className="rounded-lg border px-3 py-2" onClick={()=>void refreshCatalog()}>Sinkronkan Price List & SOH</button>
  <p role="status">{catalogStatus}</p>
  <div className="flex flex-wrap gap-4">
   <input className="bg-transparent border" placeholder="Cari model atau varian" value={q} onChange={e=>search(e.target.value)}/>
   <select aria-label="Brand" className="bg-white text-black" value={brand} onChange={e=>filter(e.target.value)}>
    <option value="">Semua brand</option>
    {Array.from(new Set(cards.map(c=>c.brand))).map(b=><option key={b}>{b}</option>)}
   </select>
   <button type="button" onClick={()=>select(Array.from(new Set([...chosen,...ids])))}>Pilih semua hasil</button>
   <button type="button" onClick={()=>select([])}>Kosongkan</button>
   <label>Margin <select className="bg-white text-black" value={margin} onChange={e=>change(+e.target.value)}>
    {[5,6,10,15].map(n=><option key={n} value={n}>{n} mm</option>)}
   </select></label>
  </div>
  <p>{sheets.length} halaman A4 · Kartu 10×10 cm / 15×12 cm · skala cetak 100%. PDF memuat spesifikasi, nama produk, harga dan SOH aktual setelah verifikasi artikel.</p>
  <button type="button" onClick={()=>void exportPdf()} disabled={!pricesVerified||busy} className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-40">{busy?'Membuat PDF…':'Ekspor PDF · Skala 100%'}</button>
  <div className="flex gap-3 overflow-x-auto">
   {sheets.map((sheet,index)=><figure key={index}>
    <div className="relative bg-white" style={{width:210,height:297}}>
     {sheet.map((id,j)=>{
      const w=cards[id].w,h=w===100?100:120,cols=w===100&&margin<=5?2:1
      return <img key={id} className="absolute outline-dashed outline-1 outline-gray-500" alt={cards[id].label} src={cards[id].image}
       style={{width:w,height:h,left:(210-cols*w)/2+j%cols*w,top:(297-2*h)/2+Math.floor(j/cols)*h}}/>
     })}
    </div>
    <figcaption>A4 · {index+1}</figcaption>
   </figure>)}
  </div>
  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
   {ids.map(i=><div key={i} className="space-y-2"><button type="button" className="rounded-xl border p-3 text-left" aria-pressed={chosen.includes(i)}
    onClick={()=>select(chosen.includes(i)?chosen.filter(j=>j!==i):[...chosen,i])}>
    <span className="rounded-full bg-blue-700 text-white px-3 py-1">{chosen.indexOf(i)+1||'A4'}</span> {cards[i].brand}
    <img alt={cards[i].label} src={cards[i].image}/>{cards[i].label}<p>{cards[i].text.slice(0,95)}</p>
   </button><label className="block text-sm">Verifikasi produk / SAP<select className="block w-full border rounded p-2 bg-white text-black" value={matches[i]||''} onChange={e=>setMatches(old=>({...old,[i]:e.target.value}))}><option value="">Need Review</option>{candidates(cards[i]).map((p,j)=><option key={p.article+'-'+j} value={p.article}>{p.name} · {p.article}</option>)}</select></label><p className="text-sm">{verified(i)?'Rp '+verified(i)!.price!.toLocaleString('id-ID')+' · SOH '+(verified(i)!.stock??'Belum diketahui'):'Need Review — harga belum diverifikasi'}</p></div>)}
  </div>
 </section>
}
