import React,{useState} from 'react'
// @ts-ignore Vite asset URL for local PDF.js worker
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
type Card={text:string;image:string;brand:string;w:number;label:string}

export default function SpecCardStudio({role,isDark}:{role:string;isDark:boolean}){
 const [cards,set]=useState<Card[]>([]),[chosen,select]=useState<number[]>([])
 const [brand,filter]=useState(''),[q,search]=useState(''),[status,msg]=useState('')
 const [busy,wait]=useState(false),[margin,change]=useState(5)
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
      result.push({text,w,image:canvas.toDataURL('image/jpeg',.92),brand,label:file.name+' · '+i})
      p.cleanup()
     }
    }finally{clearTimeout(timer);await task.destroy()}
   }
   set(result);select([]);filter('');search('');msg(result.length+' kartu lokal · Need Review')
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
 return <section className={'p-5 rounded-xl space-y-4 '+(isDark?'bg-slate-900 text-white':'bg-white text-slate-900')}>
  <h2 className="font-bold">Template Manager · Preview lokal</h2>
  <input type="file" multiple accept="application/pdf" disabled={busy} onChange={e=>{void load(Array.from(e.target.files||[]));e.target.value=''}}/>
  <p role="status">{status}</p>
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
  <p>{sheets.length} halaman A4 · Target 100% · Cetak terkunci hingga semua harga diverifikasi.</p>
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
   {ids.map(i=><button type="button" key={i} className="rounded-xl border p-3 text-left" aria-pressed={chosen.includes(i)}
    onClick={()=>select(chosen.includes(i)?chosen.filter(j=>j!==i):[...chosen,i])}>
    <span className="rounded-full bg-blue-700 text-white px-3 py-1">{chosen.indexOf(i)+1||'A4'}</span> {cards[i].brand}
    <img alt={cards[i].label} src={cards[i].image}/>{cards[i].label}<p>{cards[i].text.slice(0,95)}</p>
   </button>)}
  </div>
 </section>
}
