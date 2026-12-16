/**
 * Gate
 * Sync → scan (camera or pasted code) → instant green/red, fully offline.
 * Scans are stored on the phone and uploaded automatically when online.
 */
import QrScanner from 'qr-scanner';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, errorMessage, formatDateTime, Input, Textarea, useOnline } from '@fairseat/ui';
import { api } from '../lib/api';
import { type ScanRecord, gateStore, type SyncData } from '../offline/store';
import { checkAtGate, type GateResult } from '../offline/verify';

export function GatePage() {
  const { showId = '' } = useParams();
  const online = useOnline();
  const [sync, setSync] = useState<SyncData | null>(null);
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [gate, setGate] = useState(() => localStorage.getItem('fs.gate.name') ?? 'Gate A');
  const [result, setResult] = useState<GateResult | null>(null);
  const [paste, setPaste] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastCode = useRef<{ code: string; at: number } | null>(null);

  const reload = useCallback(async () => {
    setSync((await gateStore.getSync(showId)) ?? null);
    setScans(await gateStore.scans(showId));
  }, [showId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const doSync = async () => {
    setSyncing(true);
    setError(null);
    try {
      await upload();
      await gateStore.saveSync(await api.get<SyncData>(`/scanner/shows/${showId}/sync`));
      await reload();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSyncing(false);
    }
  };

  const upload = useCallback(async () => {
    const pending = (await gateStore.scans(showId)).filter((s) => !s.uploaded);
    if (!pending.length || !navigator.onLine) return;
    await api.post(`/scanner/shows/${showId}/scans`, { scans: pending.map(({ ticketId, result, scannedAt, gate }) => ({ ticketId, result, scannedAt, gate })) });
    await gateStore.markUploaded(pending.map((s) => s.id!));
    setScans(await gateStore.scans(showId));
  }, [showId]);

  // Auto-upload every 10 s while online.
  useEffect(() => {
    const id = setInterval(() => void upload().catch(() => undefined), 10_000);
    return () => clearInterval(id);
  }, [upload]);

  const handle = useCallback(
    async (code: string) => {
      if (!sync) return;
      const now = Date.now();
      if (lastCode.current && lastCode.current.code === code && now - lastCode.current.at < 3000) return;
      lastCode.current = { code, at: now };
      const local = await gateStore.scans(showId);
      const r = checkAtGate(code, sync, local);
      setResult(r);
      if (r.ticketId) {
        await gateStore.addScan({
          showId, ticketId: r.ticketId, result: r.ok ? 'OK' : `REJECTED:${r.reason}`, scannedAt: new Date().toISOString(),
          gate, holderName: r.holderName, seatLabel: r.seatLabel, uploaded: 0,
        });
        setScans(await gateStore.scans(showId));
      }
      navigator.vibrate?.(r.ok ? 80 : [60, 60, 60]);
    },
    [sync, showId, gate],
  );

  // Camera scanning
  useEffect(() => {
    if (!camera || !videoRef.current) return;
    const scanner = new QrScanner(videoRef.current, (res) => void handle(res.data), { highlightScanRegion: true, preferredCamera: 'environment', maxScansPerSecond: 5 });
    scanner.start().catch((e) => {
      setError(`Camera unavailable: ${errorMessage(e)}. Paste codes below instead.`);
      setCamera(false);
    });
    return () => scanner.destroy();
  }, [camera, handle]);

  const admitted = scans.filter((s) => s.result === 'OK').length;
  const rejected = scans.length - admitted;
  const pending = scans.filter((s) => !s.uploaded).length;

  return (
    <div className="space-y-5">
      <Link to="/" className="text-sm text-brand-300 hover:underline">← Change show</Link>

      <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
        <div className="text-lg font-bold">{sync?.show.eventTitle ?? 'Not synced yet'}</div>
        {sync && <div className="text-sm text-slate-400">{formatDateTime(sync.show.startsAt)}</div>}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300">
          <span>{sync ? `Synced ${formatDateTime(sync.syncedAt)} · ${Object.keys(sync.revisions).length} tickets` : 'Sync to download tickets for offline checking'}</span>
          <Button size="sm" variant={sync ? 'secondary' : 'accent'} loading={syncing} disabled={!online} onClick={doSync}>{sync ? 'Re-sync' : 'Sync now'}</Button>
        </div>
        <label className="mt-3 flex items-center gap-2 text-xs text-slate-400">
          Gate name
          <Input className="h-8 w-32 bg-white/10 py-1 text-white ring-white/20" value={gate} onChange={(e) => { setGate(e.target.value); localStorage.setItem('fs.gate.name', e.target.value); }} />
        </label>
      </div>

      {error && <div className="rounded-xl bg-red-500/15 p-3 text-sm text-red-200">{error}</div>}

      {sync && (
        <>
          {result && (
            <button onClick={() => setResult(null)} className={`block w-full rounded-3xl p-6 text-left ${result.ok ? 'bg-emerald-600' : 'bg-red-600'}`}>
              <div className="text-5xl font-black">{result.ok ? '✓ ADMIT' : '✕ STOP'}</div>
              {result.holderName && <div className="mt-3 text-2xl font-bold">{result.holderName}</div>}
              {result.seatLabel && <div className="text-lg">Seat {result.seatLabel}</div>}
              <div className="mt-2 text-sm opacity-90">{result.message}</div>
              <div className="mt-3 text-xs opacity-75">Tap to clear</div>
            </button>
          )}

          <div className="grid grid-cols-3 gap-3 text-center">
            <Tile label="Admitted" value={admitted} className="text-emerald-300" />
            <Tile label="Rejected" value={rejected} className="text-red-300" />
            <Tile label="To upload" value={pending} className="text-amber-300" />
          </div>

          <div className="overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
            {camera ? <video ref={videoRef} className="aspect-square w-full object-cover" muted playsInline /> : (
              <button className="flex aspect-[2/1] w-full flex-col items-center justify-center gap-2 text-slate-300 hover:bg-white/5" onClick={() => setCamera(true)}>
                <span className="text-4xl">📷</span> Start camera scanning
              </button>
            )}
          </div>
          {camera && <Button variant="secondary" block onClick={() => setCamera(false)}>Stop camera</Button>}

          <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <div className="text-sm font-semibold">No camera? Paste a ticket code</div>
            <Textarea rows={3} className="mt-2 bg-white/10 text-xs text-white ring-white/20" placeholder="FS1.…" value={paste} onChange={(e) => setPaste(e.target.value)} />
            <Button className="mt-2" block disabled={paste.trim().length < 10} onClick={() => { void handle(paste); setPaste(''); }}>Check ticket</Button>
          </div>

          {scans.length > 0 && (
            <div>
              <div className="mb-2 text-sm font-semibold text-slate-300">Recent scans at this phone</div>
              <ul className="divide-y divide-white/5 rounded-2xl bg-white/5 ring-1 ring-white/10">
                {scans.slice(0, 8).map((s) => (
                  <li key={s.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span>{s.result === 'OK' ? '✅' : '⛔'} {s.holderName ?? 'Unknown'} {s.seatLabel && <span className="text-slate-400">· {s.seatLabel}</span>}</span>
                    <span className="text-xs text-slate-400">{s.uploaded ? 'uploaded' : 'stored'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Tile({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className="rounded-2xl bg-white/5 py-3 ring-1 ring-white/10">
      <div className={`text-2xl font-bold tabular-nums ${className}`}>{value}</div>
      <div className="text-[11px] text-slate-400">{label}</div>
    </div>
  );
}
