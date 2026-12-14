import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Clock3, Laptop, RefreshCw, Smartphone, ShieldAlert } from "lucide-react";

type EventRow = {
  id: string; salesId: string; salesName?: string | null; event: string;
  deviceId: string; deviceType: string; browser: string; page?: string | null; createdAt: string;
};
type LoadState = "idle" | "loading" | "ready" | "maintenance" | "unavailable";
type AccessStats = { loginSuccess: number; loginFailure: number; pageOpens: number; activeAccounts: number };
const eventLabel: Record<string, string> = {
  "login-success": "Login berhasil", "login-failure": "Login gagal",
  "page-open": "Halaman dibuka", heartbeat: "Aktivitas aktif", "session-end": "Sesi selesai",
};
const formatWib = (value: string) => {
  const date = new Date(value);
  return Number.isFinite(date.valueOf())
    ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Jakarta" }).format(date)
    : "Waktu tidak tersedia";
};

export default function AccessLogV3() {
  const [ranking,setRanking]=useState<Array<{salesId:string;salesName:string;logins:number;activeMinutes:number;lastLogin:string|null;lastActivity:string}>>([]);
  const [rows, setRows] = useState<EventRow[]>([]);
  const [stats, setStats] = useState<AccessStats | null>(null);
  const [state, setState] = useState<LoadState>("idle");
  const [error, setError] = useState("");
  const [readAt, setReadAt] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [account, setAccount] = useState("");
  const [device, setDevice] = useState("");
  const [activity, setActivity] = useState("");

  const load = useCallback(async () => {
    setState("loading"); setError("");
    const query = new URLSearchParams();
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    if (account.trim()) query.set("account", account.trim());
    if (device.trim()) query.set("device", device.trim());
    if (activity) query.set("activity", activity);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch("/api/access-log-v3" + (query.size ? "?" + query.toString() : ""), {
        cache: "no-store", credentials: "same-origin", signal: controller.signal,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        const error = new Error(data?.error || "Access Log V3 tidak dapat dimuat.") as Error & { maintenance?: boolean };
        error.maintenance = data?.maintenance === true;
        throw error;
      }
      if (!Array.isArray(data.rows)) throw new Error("Format data Access Log V3 tidak valid.");
      setRanking(data.ranking || []); setRows(data.rows); setStats(data.stats && typeof data.stats === "object" ? data.stats as AccessStats : null); setReadAt(typeof data.readAt === "string" ? data.readAt : new Date().toISOString());
      setState("ready");
    } catch (cause) {
      const err = cause as Error & { maintenance?: boolean };
      setError(err.message || "Access Log V3 sementara tidak tersedia.");
      setState(err.maintenance ? "maintenance" : rows.length ? "ready" : "unavailable");
    } finally { window.clearTimeout(timeout); }
  }, [from, to, account, device, activity, rows.length]);

  useEffect(() => { void load(); }, []);

  const summary = useMemo(() => ({
    success: stats?.loginSuccess ?? rows.filter(row => row.event === "login-success").length,
    failed: stats?.loginFailure ?? rows.filter(row => row.event === "login-failure").length,
    active: stats?.activeAccounts ?? 0,
    pages: stats?.pageOpens ?? rows.filter(row => row.event === "page-open").length,
  }), [rows, stats]);

  const card = "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900";
  const input = "min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white";
  return <section className="space-y-4" aria-labelledby="access-v3-title">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">QF01 · Admin</p>
        <h2 id="access-v3-title" className="text-xl font-black text-slate-950 dark:text-white">Access Log V3</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Ringkasan login, perangkat, halaman, dan timeline dalam WIB.</p>
      </div>
      <button type="button" onClick={() => void load()} disabled={state === "loading"}
        className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">
        <RefreshCw size={15} className={state === "loading" ? "animate-spin" : ""} /> Refresh
      </button>
    </header>

    {(state === "idle" || state === "loading") && rows.length === 0 && <p role="status" className={card + " text-sm text-slate-600 dark:text-slate-300"}>Memuat aktivitas…</p>}
    {(state === "unavailable" || state === "maintenance") && rows.length === 0 &&
      <div role="status" className={card + " flex items-start gap-3 text-sm text-amber-800 dark:text-amber-200"}>
        <ShieldAlert size={18} className="mt-0.5 shrink-0" /><span>{state === "maintenance" ? "Maintenance · Access Log V3 belum diaktifkan pada lingkungan ini." : error || "Data Access Log belum tersedia."}</span>
      </div>}
    {error && rows.length > 0 && <p role="status" className="text-sm text-amber-700 dark:text-amber-300">{error} · Menampilkan data terakhir berhasil dimuat {readAt ? "pada " + formatWib(readAt) : ""}.</p>}

    {state === "ready" && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Login berhasil", summary.success, "text-emerald-600 dark:text-emerald-400"],
          ["Login gagal", summary.failed, "text-rose-600 dark:text-rose-400"],
          ["Semua akun aktif · 15 menit", summary.active, "text-sky-600 dark:text-sky-400"],
          ["Halaman dibuka", summary.pages, "text-violet-600 dark:text-violet-400"],
        ].map(([label, value, color]) => <article key={String(label)} className={card}>
          <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p><p className={"mt-1 text-2xl font-black " + color}>{value}</p>
        </article>)}
      </div>

      {ranking.length>0 && <article className={card}>
        <h3 className="font-bold">Peringkat aktivitas</h3>
        <p className="text-xs opacity-70">Sesuai filter. Estimasi durasi dari menit unik dengan heartbeat saat halaman terlihat. Semua waktu dalam WIB.</p>
        {ranking.map((r,i)=><div key={r.salesId} className="grid gap-1 py-3 border-b border-slate-500/20 text-sm md:grid-cols-4">
          <strong>{i+1}. {r.salesName || r.salesId}</strong>
          <span>{r.activeMinutes} menit · {r.logins} login</span>
          <span>Login terakhir {r.lastLogin ? formatWib(r.lastLogin) : "N/A"}</span>
          <span>Aktivitas terakhir {formatWib(r.lastActivity)}</span>
        </div>)}
      </article>}
      <div className={card + " grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5"}>
        <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Dari tanggal<input type="date" value={from} onChange={e => setFrom(e.target.value)} className={"mt-1 w-full " + input} /></label>
        <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Sampai tanggal<input type="date" value={to} onChange={e => setTo(e.target.value)} className={"mt-1 w-full " + input} /></label>
        <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Akun<input value={account} onChange={e => setAccount(e.target.value)} placeholder="Sales ID" className={"mt-1 w-full " + input} /></label>
        <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Device ID<input value={device} onChange={e => setDevice(e.target.value)} placeholder="Device ID" className={"mt-1 w-full " + input} /></label>
        <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Aktivitas<select value={activity} onChange={e => setActivity(e.target.value)} className={"mt-1 w-full " + input}>
          <option value="">Semua aktivitas</option>{Object.entries(eventLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <div className="sm:col-span-2 xl:col-span-5 flex items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">Filter diterapkan dengan Refresh. {readAt ? "Data terakhir: " + formatWib(readAt) : ""}{rows.length >= 1500 ? " · Timeline dibatasi 1.500 baris; angka ringkasan tetap dihitung penuh." : ""}</p>
          <button type="button" onClick={() => void load()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold dark:border-slate-700">Terapkan</button>
        </div>
      </div>

      <div className={card + " overflow-hidden p-0"}>
        <div className="border-b border-slate-200 p-4 dark:border-slate-700"><h3 className="font-bold text-slate-950 dark:text-white">Timeline aktivitas</h3></div>
        {rows.length === 0 ? <p className="p-5 text-sm text-slate-500">Tidak ada catatan pada filter yang dipilih.</p> : <ol className="divide-y divide-slate-200 dark:divide-slate-800">
          {rows.map(row => <li key={row.id} className="flex flex-wrap items-start gap-3 p-4">
            <span className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {row.deviceType === "Mobile" ? <Smartphone size={17} /> : <Laptop size={17} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900 dark:text-white">{eventLabel[row.event] || row.event} · {row.salesName || "Akun tidak terverifikasi"}</p>
              <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">{row.salesId} · {row.deviceType} · {row.browser} · Device {row.deviceId}{row.page ? " · " + row.page : ""}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><Clock3 size={12} />{formatWib(row.createdAt)}</p>
            </div>
            <Activity size={15} className="text-slate-400" />
          </li>)}
        </ol>}
      </div>
    </>}
  </section>;
}
