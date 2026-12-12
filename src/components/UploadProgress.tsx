import React from "react";
export type UploadState = { label: string; percent?: number; state: "active" | "ready" | "done" | "error" };
type Report = (state: UploadState) => void;
export function readUploadFile(file: File, format: "dataURL", report: Report): Promise<string>;
export function readUploadFile(file: File, format: "arrayBuffer", report: Report): Promise<ArrayBuffer>;
export function readUploadFile(file: File, format: "dataURL" | "arrayBuffer", report: Report): Promise<string | ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    report({label:"Membaca file",percent:0,state:"active"});
    reader.onprogress = e => report({label:"Membaca file",percent:e.lengthComputable && e.total ? Math.round(100*e.loaded/e.total) : undefined,state:"active"});
    reader.onerror = () => reject(new Error("File tidak dapat dibaca."));
    reader.onabort = () => reject(new Error("Pembacaan file dibatalkan."));
    reader.onload = () => reader.result === null ? reject(new Error("File kosong.")) : resolve(reader.result);
    if (format === "dataURL") reader.readAsDataURL(file); else reader.readAsArrayBuffer(file);
  });
}
export function postUploadJson(url: string, body: unknown, report: Report, processingLabel: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST",url);
    xhr.setRequestHeader("Content-Type","application/json");
    report({label:"Mengirim file ke server",percent:0,state:"active"});
    xhr.upload.onprogress = e => report({label:"Mengirim file ke server",percent:e.lengthComputable && e.total ? Math.round(100*e.loaded/e.total) : undefined,state:"active"});
    xhr.upload.onload = () => report({label:processingLabel,state:"active"});
    xhr.onerror = () => reject(new Error("Koneksi terputus. Periksa status sebelum mengulangi upload."));
    xhr.onabort = () => reject(new Error("Upload dibatalkan. Periksa status sebelum mencoba lagi."));
    xhr.onload = () => {
      let data: any;
      try { data = JSON.parse(xhr.responseText); } catch { reject(new Error("Respons server tidak valid. Periksa status sebelum mengulangi upload.")); return; }
      if (xhr.status < 200 || xhr.status >= 300 || !data) reject(new Error(data?.error || "Upload gagal (HTTP "+xhr.status+")."));
      else resolve(data);
    };
    xhr.send(JSON.stringify(body));
  });
}
export default function UploadProgress({value}:{value:UploadState|null}) {
  if (!value) return null;
  const active = value.state === "active", known = typeof value.percent === "number";
  const percent = known ? Math.max(0,Math.min(100,value.percent!)) : undefined;
  return <div className="space-y-2 rounded-xl border border-slate-400/20 p-3" role="status" aria-live="polite">
    <div className="flex items-center justify-between gap-2 text-xs font-semibold"><span className={value.state==="error"?"text-rose-500":value.state==="done"||value.state==="ready"?"text-emerald-500":"text-blue-500"}>{value.label}</span><span className="tabular-nums">{known?percent+"%":active?"Memproses…":""}</span></div>
    <div role="progressbar" aria-label={value.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 overflow-hidden rounded-full bg-slate-400/20">
      {known?<div className={"h-full rounded-full transition-all duration-200 "+(value.state==="done"||value.state==="ready"?"bg-emerald-500":value.state==="error"?"bg-rose-500":"bg-blue-500")} style={{width:percent+"%"}}/>:active?<div className="h-full w-full animate-pulse rounded-full bg-blue-500/70"/>:null}
    </div>
    {active&&!known&&<p className="text-[11px] opacity-70">Server sedang memproses. Persentase tahap ini tidak tersedia.</p>}
  </div>;
}
