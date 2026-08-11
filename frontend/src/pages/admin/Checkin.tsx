import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { adminApi } from '@/api';
import { Card, Button, Field, Input, PageLoader, EmptyState, Badge, Modal } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatDateTime, formatDate } from '@/utils/format';

interface CheckinTicket {
  id: number;
  ticket_no: string;
  visitor_name?: string | null;
  visitor_email?: string | null;
  event_title?: string;
  venue?: string | null;
  date?: string | null;
  round_label?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  booking_no?: string;
  event_type?: string;
}

interface CheckinData {
  tickets: Array<{ ticket: CheckinTicket; status: string }>;
  already_used: Array<{ ticket: CheckinTicket; status: string }>;
  points_earned: number;
  checked_in: number;
  booking_no?: string | null;
  kind?: 'redeemed';
}

interface ScanPopup {
  ok: boolean;
  message: string;
  data?: CheckinData;
}

// เสียงแจ้งเตือนผลการสแกน — แยกโทนเสียงแต่ละสถานะ (ไม่ต้องมีไฟล์เสียง)
const beep = (type: 'ok' | 'warn' | 'err') => {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    const dur = type === 'ok' ? 0.22 : 0.4;
    o.type = 'sine';
    o.frequency.setValueAtTime(type === 'ok' ? 880 : type === 'warn' ? 440 : 220, ctx.currentTime);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.start();
    o.stop(ctx.currentTime + dur);
    o.onended = () => { void ctx.close(); };
  } catch { /* เสียงถูกเบราว์เซอร์บล็อก → เงียบ */ }
};

function cameraErrorMessage(e: unknown): string {
  const name = e instanceof DOMException ? e.name : (e as { name?: string })?.name;
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณาอนุญาตกล้องในเบราว์เซอร์แล้วลองใหม่';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'ไม่พบกล้องในเครื่องนี้ กรุณาใช้โหมดกรอกรหัสด้วยตนเองแทน';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'กล้องถูกใช้งานจากโปรแกรมอื่นอยู่ กรุณาปิดโปรแกรมอื่นแล้วลองใหม่';
  }
  if (name === 'InsecureContextError' || name === 'SecurityError') {
    return 'เบราว์เซอร์บล็อกการเปิดกล้อง ต้องเข้าผ่าน HTTPS หรือ localhost เท่านั้น';
  }
  return e instanceof Error ? e.message : 'เปิดกล้องไม่สำเร็จ กรุณาลองใหม่';
}

export default function Checkin() {
  const toast = useToast();
  const qc = useQueryClient();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);
  // Cooldown: กัน decode ซ้ำของ QR ตัวเดิมที่ยังค้างในภาพกล้อง (2 วิ)
  // หลัง cooldown ถ้าแสดง QR เดิมอีกจะถูกประมวลผลใหม่ → ระบบแจ้ง "ใช้แล้ว"
  const lastScanRef = useRef<{ payload: string; at: number } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState('');
  const [popup, setPopup] = useState<ScanPopup | null>(null);
  const [location, setLocation] = useState('ทางเข้า');
  const [scanStatus, setScanStatus] = useState('');

  const { data: logsData, isLoading } = useQuery({ queryKey: ['checkin-logs'], queryFn: () => adminApi.checkinLogs() });
  const logs = logsData?.data ?? [];

  const stopScan = async () => {
    if (scannerRef.current) {
      try { await scannerRef.current.stop(); } catch { /* noop */ }
      try { await scannerRef.current.clear(); } catch { /* noop */ }
      scannerRef.current = null;
    }
    setScanning(false);
    setScanStatus('');
  };

  const resumeScan = () => {
    processingRef.current = false;
    setPopup(null);
    void startScan();
  };

  const handlePayload = async (payload: string) => {
    const raw = String(payload ?? '').trim();
    if (!raw || processingRef.current) return;
    const now = Date.now();
    // ข้าม QR ตัวเดิมที่ยังอยู่ในภาพกล้องหลังกดตกลงทันที (เฟรมซ้ำ, < 2 วิ)
    if (lastScanRef.current && lastScanRef.current.payload === raw && now - lastScanRef.current.at < 2000) {
      return;
    }
    processingRef.current = true;
    // ปิดกล้องชั่วคราว (release กล้อง + clean) แล้วโชว์ป็อปอัพ ผลลัพธ์
    await stopScan();
    try {
      const res = await adminApi.scanCheckin(raw, location);
      const data = res.data as CheckinData;
      lastScanRef.current = { payload: raw, at: now };
      const allUsed = data.checked_in === 0 && data.kind !== 'redeemed';
      const partlyUsed = data.checked_in > 0 && data.already_used.length > 0;
      setPopup({
        ok: true,
        message: data.kind === 'redeemed'
          ? `แลกรับบัตรการจองแล้ว · สร้างการจอง ${data.booking_no ?? ''} สำเร็จ`
          : allUsed
            ? 'QR Code นี้ถูกใช้ไปแล้ว'
            : partlyUsed
              ? `สแกนถูกต้อง เช็คอินสำเร็จ (${data.checked_in} ใบ) · ${data.already_used.length} ใบถูกใช้ไปแล้ว`
              : `สแกนถูกต้อง เช็คอินสำเร็จ (${data.checked_in} ใบ)`,
        data,
      });
      beep(data.kind === 'redeemed' ? 'ok' : partlyUsed ? 'warn' : allUsed ? 'warn' : 'ok');
      qc.invalidateQueries({ queryKey: ['checkin-logs'] });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'ตรวจสอบไม่สำเร็จ';
      setPopup({ ok: false, message: msg });
      beep('err');
    }
  };

const startScan = async () => {
    await stopScan();
    setPopup(null);
    setScanning(true);
    setScanStatus('กำลังเปิดกล้อง…');
    const scanner = new Html5Qrcode('qr-reader');
    scannerRef.current = scanner;
    let lastErr: unknown;
    // ลองกล้องหลังก่อน แล้ว fallback กล้องหน้า / กล้องเริ่มต้น (เครื่องที่ไม่มีกล้องหลังจะไม่ error)
    for (const facingMode of ['environment', 'user', undefined] as const) {
      try {
        await scanner.start(
          facingMode ? { facingMode } : {},
          {
            fps: 30,
            // ใช้พื้นที่สแกนให้ใหญ่ที่สุดในเฟรม — QR ที่ใหญ่กว่ากรอบจะไม่ถูกอ่าน
            qrbox: (vw: number, vh: number) => ({
              width: Math.max(200, Math.round(vw * 0.9)),
              height: Math.max(200, Math.round(vh * 0.9)),
            }),
            formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
            experimentalFeatures: { useBarCodeDetectorIfSupported: true },
          } as unknown as Parameters<typeof scanner.start>[1],
          (decoded) => { setScanStatus(''); void handlePayload(decoded); },
          () => { /* ไม่ setState ทุกเฟรม เพื่อกัน re-render ถี่จนค้าง */ },
        );
        setScanStatus('พร้อมสแกน… จ่อ QR Code ให้เต็มกรอบ');
        return;
      } catch (e) {
        lastErr = e;
      }
    }
    setScanning(false);
    scannerRef.current = null;
    toast.error(cameraErrorMessage(lastErr));
  };

  useEffect(() => () => { void stopScan(); }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">เช็คอินผู้เข้าชม</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <Card className="p-5">
            <h2 className="mb-3 font-bold text-ink">สแกน QR ตั๋ว</h2>
            <div id="qr-reader" className="aspect-square w-full max-w-80 overflow-hidden rounded-default bg-black/90" />
            {scanning && (
              <p className="mt-2 text-center text-xs text-gray-400">{scanStatus || 'กำลังค้นหา QR Code…'}</p>
            )}
            <div className="mt-3 flex gap-2">
              {!scanning ? (
                <Button onClick={startScan}>เริ่มสแกน</Button>
              ) : (
                <Button variant="danger" onClick={() => void stopScan()}>หยุด</Button>
              )}
              <Field label="สถานที่เช็คอิน" hint="">
                <Input value={location} onChange={(e) => setLocation(e.target.value)} />
              </Field>
            </div>
          </Card>

          <Card className="mt-4 p-5">
            <h2 className="mb-3 font-bold text-ink">กรอกรหัสด้วยตนเอง</h2>
            <div className="flex gap-2">
              <Input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="วาง payload QR, BK-XXXX หรือ TK-XXXX" />
              <Button onClick={() => { if (manual.trim()) void handlePayload(manual.trim()); }}>ตรวจสอบ</Button>
            </div>
            <p className="mt-2 text-xs text-gray-400">รองรับ JSON payload ที่ออกให้จากระบบ เลขจอง BK- หรือเลขตั๋ว TK-</p>
          </Card>
        </div>

        <div>
          <h2 className="mb-3 font-bold text-ink">ประวัติเช็คอินล่าสุด</h2>
          {isLoading ? (
            <PageLoader />
          ) : logs.length === 0 ? (
            <EmptyState icon="🎟" title="ยังไม่มีประวัติ" />
          ) : (
            <div className="space-y-2">
              {logs.map((l: { id: number; ticket_no?: string; booking_no?: string; visitor_name?: string; visitor_email?: string; event_title?: string; date?: string | null; round_label?: string | null; start_time?: string | null; location?: string | null; status: string; created_at: string }, i: number) => (
                <Card key={l.id ?? i} className="p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-semibold text-ink">{l.visitor_name ?? l.ticket_no ?? '-'}</p>
                      {l.visitor_email && <p className="truncate text-xs text-gray-400">{l.visitor_email}</p>}
                      <p className="truncate text-xs text-ink/80">
                        {l.event_title ? `${l.event_title} · ` : ''}
                        <span className="font-semibold">{l.ticket_no ?? l.booking_no ?? '-'}</span>
                        {l.date ? ` · ${l.round_label ?? l.start_time ?? ''}` : ''}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatDateTime(l.created_at)}{l.location ? ` · ${l.location}` : ''}
                      </p>
                    </div>
                    <Badge status={l.status} />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal open={popup !== null} onClose={() => void resumeScan()}>
        {popup && (
          <div className="text-center">
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl ${
              popup.data?.kind === 'redeemed' ? 'bg-emerald-100 text-emerald-600' : popup.data && (popup.data.checked_in === 0 || popup.data.already_used.length > 0) ? 'bg-amber-100 text-amber-600' : popup.ok ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-500'
            }`}>
              {popup.ok ? (popup.data?.kind === 'redeemed' ? '✓' : popup.data && (popup.data.checked_in === 0 || popup.data.already_used.length > 0) ? '⚠' : '✓') : '✕'}
            </div>
            <h3 className={`mt-4 text-xl font-extrabold ${
              popup.data?.kind === 'redeemed' ? 'text-emerald-700' : popup.data && (popup.data.checked_in === 0 || popup.data.already_used.length > 0) ? 'text-amber-700' : popup.ok ? 'text-emerald-700' : 'text-red-600'
            }`}>{popup.message}</h3>
            {popup.ok && popup.data && (
              <div className="mt-5 space-y-3 text-left">
                {popup.data.booking_no && (
                  <p className="flex items-center justify-between gap-4 rounded-default bg-mist p-3 text-sm">
                    <span className="text-gray-500">เลขที่การจอง</span>
                    <span className="font-semibold text-ink">{popup.data.booking_no}</span>
                  </p>
                )}
                {[...popup.data.tickets, ...popup.data.already_used].map(({ ticket, status }, i) => {
                  const used = status !== 'checked_in';
                  return (
                  <div key={ticket.ticket_no ?? i} className={`space-y-2 rounded-default p-4 text-sm ${used ? 'bg-amber-50' : 'bg-mist'}`}>
                    <p className="flex items-center justify-between gap-4">
                      <span className="text-gray-500">ตั๋ว</span>
                      <span className="flex items-center gap-2">
                        <span className="font-semibold text-ink">{ticket.ticket_no}</span>
                        <Badge status={status} />
                      </span>
                    </p>
                    {ticket.visitor_name && (
                      <p className="flex justify-between gap-4"><span className="text-gray-500">ผู้เข้าชม</span><span className="font-semibold text-ink">{ticket.visitor_name}</span></p>
                    )}
                    {ticket.event_title && (
                      <p className="flex items-start justify-between gap-4 text-left">
                        <span className="flex-none text-gray-500">นิทรรศการ / กิจกรรม</span>
                        <span className="font-semibold text-ink">{ticket.event_title}</span>
                      </p>
                    )}
                    {ticket.date && (
                      <p className="flex justify-between gap-4">
                        <span className="text-gray-500">รอบ</span>
                        <span className="font-semibold text-ink">
                          {formatDate(ticket.date)}{ticket.round_label ? ` · ${ticket.round_label}` : ticket.start_time ? ` · ${ticket.start_time}` : ''}
                        </span>
                      </p>
                    )}
                    {ticket.venue && (
                      <p className="flex justify-between gap-4"><span className="text-gray-500">สถานที่</span><span className="font-semibold text-ink">{ticket.venue}</span></p>
                    )}
                  </div>
                  );
                })}
                {popup.data.points_earned ? (
                  <p className="flex items-center justify-between gap-4 rounded-default bg-mist p-3 text-sm">
                    <span className="text-gray-500">คะแนนสะสม</span>
                    <span className="font-semibold text-primary-600">+{popup.data.points_earned}</span>
                  </p>
                ) : null}
              </div>
            )}
            {!popup.ok && <p className="mt-4 text-sm text-gray-500">กรุณาตรวจสอบ QR Code ให้ถูกต้องแล้วลองอีกครั้ง</p>}
            <Button className="mt-6 w-full" onClick={() => void resumeScan()}>
              {popup.ok ? 'ตกลง · สแกนถัดไป' : 'ปิด'}
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}