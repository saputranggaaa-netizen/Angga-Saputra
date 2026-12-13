import React, { useEffect, useState } from "react";
import { reportSmartIssue } from "../lib/smartIssueReporter";
import { Check, CreditCard, LoaderCircle, ShieldAlert } from "lucide-react";

type Mode = "checking" | "ready" | "maintenance" | "unavailable";
const endpoint = "/api/bnpl-manual-input";

async function request(method: "GET" | "POST", body?: unknown, signal?: AbortSignal) {
  const response = await fetch(endpoint, {
    method, cache: "no-store", credentials: "same-origin", signal,
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error || "Input BNPL sementara tidak tersedia.") as Error & { maintenance?: boolean };
    error.maintenance = data?.maintenance === true;
    throw error;
  }
  return data;
}

export default function BnplManualInput({ onSaved }: { onSaved?: () => void }) {
  const [mode, setMode] = useState<Mode>("checking");
  const [invoice, setInvoice] = useState("");
  const [amount, setAmount] = useState("");
  const [tender, setTender] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    request("GET", undefined, controller.signal)
      .then(() => setMode("ready"))
      .catch((err: Error & { maintenance?: boolean }) => setMode(err.maintenance ? "maintenance" : "unavailable"))
      .finally(() => window.clearTimeout(timer));
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || mode !== "ready") return;
    setBusy(true); setError(""); setMessage("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    try {
      const data = await request("POST", { invoice: invoice.trim(), amount: Number(amount), tender }, controller.signal);
      setMessage(data.verified
        ? "Tersimpan di tab BNPL baris " + data.row + (data.date ? " · tanggal " + data.date : " · tanggal mengikuti formula invoice")
        : "Permintaan tersimpan. Verifikasi Sheet tertunda; jangan kirim ulang invoice ini.");
      setInvoice(""); setAmount(""); setTender("");
      onSaved?.();
    } catch (err) {
      reportSmartIssue("bnpl-manual-input","WRITE_FAILED");
      setError(err instanceof Error ? err.message : "Penyimpanan BNPL gagal.");
    } finally {
      window.clearTimeout(timer); setBusy(false);
    }
  };

  const panel = "rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60";
  return <section className={panel + " space-y-3"} aria-labelledby="bnpl-manual-title">
    <div className="flex items-center gap-2">
      {mode === "maintenance" || mode === "unavailable" ? <ShieldAlert size={17} className="text-amber-500" /> : <CreditCard size={17} className="text-sky-600 dark:text-sky-400" />}
      <h3 id="bnpl-manual-title" className="font-bold text-sm">Input Manual BNPL</h3>
      {mode === "checking" && <LoaderCircle size={14} className="animate-spin text-slate-400" />}
    </div>
    {mode === "checking" && <p className="text-xs text-slate-500">Memeriksa koneksi tab BNPL…</p>}
    {(mode === "maintenance" || mode === "unavailable") && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">Maintenance · Input BNPL sementara tidak tersedia. Ringkasan dan menu lain tetap dapat digunakan.</p>}
    {mode === "ready" && <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
      <label className="space-y-1 text-xs font-medium">No. Invoice
        <input required maxLength={40} value={invoice} onChange={e => setInvoice(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" autoComplete="off" />
      </label>
      <label className="space-y-1 text-xs font-medium">Nominal (Rp)
        <input required type="number" min="1" step="1" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" />
      </label>
      <label className="space-y-1 text-xs font-medium">Tender Partner
        <select required value={tender} onChange={e => setTender(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="">Pilih partner</option>
          {["Kredivo", "Indodana", "HCI", "Laku 6", "Shopeepaylater", "Akulaku", "SF+"].map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
        {busy ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />} {busy ? "Menyimpan…" : "Simpan BNPL"}
      </button>
    </form>}
    {error && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    {message && <p role="status" className="text-xs text-emerald-700 dark:text-emerald-300">{message}</p>}
    <p className="text-[11px] text-slate-500">Data hanya dikirim ke tab BNPL kolom G:I. Tanggal di kolom F dihitung otomatis dari invoice.</p>
  </section>;
}
