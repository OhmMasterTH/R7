import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { eventsApi, bookingApi, memberApi } from '@/api';
import { getApiErrorMessage } from '@/api/client';
import { Card, Button, Field, Input, Select, Textarea } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatTHB, formatDate, formatTime } from '@/utils/format';
import type { PriceBreakdown, MuseumEvent } from '@/types';

type Step = 'activity' | 'payment' | 'done';

interface Selection {
  id: number;
  event_id: number;
  event_title: string;
  date: string;
  label: string;
  start_time: string | null;
  end_time: string | null;
  unit_price: number;
  quantity: number;
  capacity: number;
  booked: number;
  remaining: number;
  guests: Array<{ name: string; phone: string }>;
}

const STEP_LABELS = ['เลือกกิจกรรม · ผู้ร่วม · ติดต่อ', 'ชำระเงิน', 'เสร็จสิ้น'];
const BOOKING_TYPES = [
  { key: 'individual', name: 'บุคคลทั่วไป', desc: 'ราคาคำนวณตามจำนวนคน · 1 QR ต่อคน' },
  { key: 'family', name: 'ครอบครัว', desc: 'บัตรหลัก + บัตรสมาชิกในครอบครัว' },
  { key: 'group', name: 'กลุ่ม / หมู่คณะ', desc: 'โรงเรียน องค์กร หน่วยงาน' },
] as const;

const PAYMENT_METHODS = [
  {
    key: 'promptpay',
    name: 'PromptPay',
    note: 'สแกน QR Thai QR / โอนแล้วยืนยัน',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h4v4h-4z" fill="currentColor" stroke="none" />
        <path d="M20 14h4v4h-4z" fill="currentColor" stroke="none" />
        <path d="M14 20h1v2.5h-1z" fill="currentColor" stroke="none" />
        <path d="M21 20v4h0.5" fill="none" />
      </svg>
    ),
  },
  {
    key: 'card',
    name: 'บัตรเครดิต / เดบิต',
    note: 'Visa · Mastercard · JCB',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
        <path d="M6 15h4" />
      </svg>
    ),
  },
  {
    key: 'banking',
    name: 'Mobile Banking',
    note: 'โอนผ่านแอพธนาคารทุกธนาคาร',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 8l9-5 9 6H3z" />
        <path d="M3 8v9M21 8v9" />
        <path d="M6 21h12M9 9v7M15 9v7" />
      </svg>
    ),
  },
] as const;

function RoundLine({ date, label, start_time, end_time, className = '' }: { date: string; label?: string | null; start_time?: string | null; end_time?: string | null; className?: string }) {
  const timePart = start_time && end_time
    ? `${formatTime(start_time)} – ${formatTime(end_time)} น.`
    : start_time
      ? formatTime(start_time)
      : '';
  const labelPart = label && label !== formatTime(start_time) ? label : '';
  const parts = [formatDate(date), labelPart, timePart].filter(Boolean);
  return <p className={className}>{parts.join(' · ')}</p>;
}

export default function BookingFlow() {
  const [params] = useSearchParams();
  const toast = useToast();

  const [step, setStep] = useState<Step>('activity');
  const [selections, setSelections] = useState<Selection[]>([]);
  const [bookingType, setBookingType] = useState<'individual' | 'family' | 'group'>('individual');
  const [groupType, setGroupType] = useState('school');
  const [groupName, setGroupName] = useState('');
  const [contact, setContact] = useState({ name: '', email: '', phone: '', note: '' });
  const [coupon, setCoupon] = useState('');
  const [usePoints, setUsePoints] = useState(false);
  const [method, setMethod] = useState('promptpay');
  const [createdBooking, setCreatedBooking] = useState<{ booking_no: string; status: string; price?: PriceBreakdown } | null>(null);
  const [paidResult, setPaidResult] = useState<{ tickets: Array<{ id: number; ticket_no: string; qr_image?: string; event_title?: string; date?: string | null }> } | null>(null);
  const [adding, setAdding] = useState(false);
  const [addingEventId, setAddingEventId] = useState<number | null>(null);
  const [groupImporting, setGroupImporting] = useState(false);

  const { data: profileData } = useQuery({ queryKey: ['profile'], queryFn: () => memberApi.profile(), refetchOnWindowFocus: false });
  const { data: eventsData } = useQuery({ queryKey: ['events', 'all'], queryFn: () => eventsApi.list({ limit: 50 }) });
  const allEvents: MuseumEvent[] = eventsData?.data ?? [];

  // Preload from query params (event + round)
  useEffect(() => {
    const eventId = Number(params.get('event'));
    const roundId = Number(params.get('round'));
    if (eventId && roundId && eventsData) {
      const ev = allEvents.find((e) => e.id === eventId);
      const rd = ev?.rounds?.find((r) => r.id === roundId);
      if (ev && rd) {
        setSelections([
          {
            id: roundId,
            event_id: ev.id,
            event_title: ev.title,
            date: rd.date,
            label: rd.label ?? formatTime(rd.start_time),
            start_time: rd.start_time,
            end_time: rd.end_time,
            unit_price: rd.price,
            quantity: 1,
            capacity: rd.capacity,
            booked: rd.booked,
            remaining: Math.max(0, rd.capacity - rd.booked),
            guests: [],
          },
        ]);
      }
    }
  }, [eventsData, params]);

  const availableRounds = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const out: Array<{ round_id: number; event: MuseumEvent; event_id: number; event_title: string; date: string; label: string; start_time: string | null; end_time: string | null; unit_price: number; remaining: number }> = [];
    for (const ev of allEvents) {
      for (const r of ev.rounds ?? []) {
        if (r.date < today || r.status !== 'open') continue;
        const remaining = r.capacity - r.booked;
        if (remaining <= 0) continue;
        out.push({ round_id: r.id, event: ev, event_id: ev.id, event_title: ev.title, date: r.date, label: r.label ?? formatTime(r.start_time), start_time: r.start_time, end_time: r.end_time, unit_price: r.price, remaining });
      }
    }
    return out;
  }, [allEvents]);

  const availableEvents = useMemo(() => {
    const map = new Map<number, { event: MuseumEvent; rounds: Array<{ round_id: number; event_id: number; event_title: string; date: string; label: string; start_time: string | null; end_time: string | null; unit_price: number; remaining: number }> }>();
    for (const r of availableRounds) {
      const group = map.get(r.event_id);
      if (group) {
        group.rounds.push(r);
      } else {
        map.set(r.event_id, { event: r.event, rounds: [r] });
      }
    }
    return Array.from(map.values());
  }, [availableRounds]);

  const items = useMemo(
    () => selections.map((s) => ({ event_id: s.event_id, event_round_id: s.id, quantity: s.quantity })),
    [selections],
  );

  const { data: previewData, isFetching } = useQuery({
    queryKey: ['booking-preview', items, coupon, usePoints],
    queryFn: () => bookingApi.preview({ booking_type: bookingType, items, coupon_code: coupon || undefined, use_points: usePoints }),
    enabled: step !== 'done' && items.length > 0,
  });
  const preview: PriceBreakdown = previewData?.data;

  const member = profileData?.data;

  const isIndividual = bookingType === 'individual';
  const contactEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email);

  const totalVisitorCount = selections.reduce((s, x) => s + x.quantity, 0);
  const subtotal = selections.reduce((s, x) => s + x.unit_price * x.quantity, 0);

  useEffect(() => {
    if (isIndividual && selections.some((s) => s.quantity !== 1)) {
      setSelections((prev) => prev.map((s) => ({ ...s, quantity: 1 })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIndividual]);

  const addSelection = (round: { round_id: number; event_id: number; event_title: string; date: string; label: string; start_time: string | null; end_time: string | null; unit_price: number; remaining: number }) => {
    if (selections.some((s) => s.id === round.round_id)) {
      toast.info('กิจกรรมนี้ถูกเพิ่มแล้ว');
      return;
    }
    setSelections((prev) => [
      ...prev,
      {
        id: round.round_id,
        event_id: round.event_id,
        event_title: round.event_title,
        date: round.date,
        label: round.label,
        start_time: round.start_time,
        end_time: round.end_time,
        unit_price: round.unit_price,
        quantity: 1,
        capacity: 300,
        booked: 0,
        remaining: round.remaining,
        guests: [],
      },
    ]);
    setAdding(false);
  };

  const applyQuantity = (id: number, q: number) => {
    const sel = selections.find((s) => s.id === id);
    if (!sel) return;
    const clamped = isIndividual ? 1 : Math.max(1, Math.min(q, sel.remaining));
    if (clamped === sel.quantity) return;
    setSelections((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const guests = s.guests.slice(0, clamped - 1);
        while (guests.length < clamped - 1) guests.push({ name: '', phone: '' });
        return { ...s, quantity: clamped, guests };
      }),
    );
  };

  const updateGuest = (id: number, index: number, patch: Partial<{ name: string; phone: string }>) => {
    setSelections((prev) => prev.map((s) => (s.id !== id ? s : { ...s, guests: s.guests.map((g, j) => (j === index ? { ...g, ...patch } : g)) })));
  };

  const namedVisitors = selections.flatMap((s) => [
    { name: contact.name, email: contact.email, phone: contact.phone },
    ...s.guests.map((g) => ({ name: g.name, email: contact.email, phone: g.phone })),
  ]);

  const visitorsReady = !isIndividual && selections.every((s) => s.guests.every((g) => g.name.trim() !== ''));
  const blockedHint =
    selections.length === 0
      ? 'ยังไม่ได้เลือกกิจกรรม — เลือกที่ส่วน "เพิ่มกิจกรรม" ด้านบน'
      : isIndividual
        ? contactEmailValid
          ? ''
          : 'กรอกอีเมลรับตั๋ว / QR Code ให้ถูกต้อง'
        : visitorsReady
          ? ''
          : 'กรอกชื่อผู้ร่วมเพิ่มเติม (คนที่ 2 เป็นต้นไป) ให้ครบทุกรอบ';
  const canProceed = selections.length > 0 && (isIndividual ? contactEmailValid : visitorsReady);

  const createAndPay = async () => {
    try {
      const res = await bookingApi.create({
        booking_type: bookingType,
        group_type: bookingType === 'group' ? groupType : undefined,
        group_name: bookingType === 'group' && groupType === 'organization' ? groupName.trim() || undefined : undefined,
        items,
        group_visitors: bookingType === 'group' ? namedVisitors : undefined,
        visitors: bookingType === 'individual' ? [{ name: contact.name, email: contact.email, phone: contact.phone }] : bookingType === 'family' ? namedVisitors : [],
        contact_name: contact.name,
        contact_email: contact.email || undefined,
        contact_phone: contact.phone,
        special_request: contact.note || undefined,
        coupon_code: coupon || undefined,
        use_points: usePoints,
      });
      setCreatedBooking({ booking_no: res.data.booking_no, status: res.data.status, price: res.data.price });
      if (res.data.status === 'pending_payment') {
        setStep('payment');
      } else {
        setStep('done');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ไม่สามารถสร้างการจองได้');
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await bookingApi.groupTemplate();
      const url = URL.createObjectURL(blob as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'template-visitors.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('ไม่สามารถดาวน์โหลด template ได้');
    }
  };

  const handleUploadExcel = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setGroupImporting(true);
    try {
const res = await bookingApi.groupUpload(file);
      const rows = (res.data ?? []) as Array<{ name?: string; email?: string; phone?: string }>;
      const list = rows.slice(0, 500).map((v) => ({ name: v.name ?? '', email: v.email ?? '', phone: v.phone ?? '' }));
      const canAdd = selections.reduce((a, s) => a + Math.max(0, s.remaining - s.quantity), 0);
      if (list.length > canAdd) {
        toast.error(`ไฟล์มี ${list.length} คน แต่รอบนี้เพิ่มที่นั่งได้อีก ${canAdd} คน — ลดรายชื่อหรือเลือกเพิ่มรอบก่อน`);
        return;
      }
      setSelections((prev) => {
        let pending = list.map((v) => ({ name: v.name, phone: v.phone ?? '' }));
        return prev.map((s) => {
          if (pending.length === 0) return s;
          const room = Math.max(0, s.remaining - s.quantity);
          const take = Math.min(room, pending.length);
          const assigned = pending.slice(0, take);
          pending = pending.slice(take);
          if (assigned.length === 0) return s;
          return { ...s, quantity: s.quantity + assigned.length, guests: [...s.guests, ...assigned] };
        });
      });
      toast.success(`นำเข้ารายชื่อ ${list.length} คนจากไฟล์ Excel`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setGroupImporting(false);
    }
  };

  const handleDownloadPdf = async (ticketId: number) => {
    if (!createdBooking) return;
    try {
      const blob = await bookingApi.ticketPdf(createdBooking.booking_no, ticketId);
      const url = URL.createObjectURL(blob as Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ticket-${ticketId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('ไม่สามารถดาวน์โหลดตั๋วได้');
    }
  };

  const handlePay = async () => {
    if (!createdBooking) return;
    try {
      const res = await bookingApi.pay(createdBooking.booking_no, method);
      setPaidResult(res.data);
      setStep('done');
      toast.success('ชำระเงินสำเร็จ สร้างตั๋วแล้ว');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ชำระเงินไม่สำเร็จ');
    }
  };

  const stepIndex = STEP_LABELS.indexOf(
    step === 'activity' ? STEP_LABELS[0] : step === 'payment' ? 'ชำระเงิน' : 'เสร็จสิ้น',
  );

  const SectionHead = ({ no, title, hint }: { no: string; title: string; hint?: string }) => (
    <div className="mb-6 flex items-center gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-300 bg-gold-50 font-serif text-base font-bold text-gold-700">
        {no}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-serif text-xl font-semibold text-ink">{title}</h3>
        {hint && <p className="mt-0.5 text-sm text-stone-500">{hint}</p>}
      </div>
      <span className="hidden h-px w-24 shrink-0 bg-gradient-to-r from-gold-300/80 to-transparent sm:block" />
    </div>
  );

  const Divider = () => (
    <div className="my-7 h-px bg-gradient-to-r from-stone-200 via-gold-200/70 to-stone-200" />
  );

  const Seats = ({ n, low }: { n: number; low?: boolean }) => {
    const entity = low === true || (low === undefined && n <= 3);
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-ui text-[11px] font-semibold ${entity ? 'bg-gold-100 text-gold-800' : 'bg-moss-100 text-moss-700'}`}>
        {entity ? `เหลือน้อย · ${n} ที่` : `เหลือ ${n} ที่`}
      </span>
    );
  };

  const Ticket = () => {
    const empty = selections.length === 0;
    const total = preview?.total ?? subtotal;
    return (
      <aside id="ticket" aria-label="สรุปการจอง" className="lg:sticky lg:top-24">
        <div className="relative overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-stone-200">
          <div className="bg-gradient-to-r from-primary-700 to-primary-600 px-6 py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow text-gold-300">ชั่วคราว · สำรองออนไลน์</p>
                <p className="mt-1 font-serif text-lg font-bold leading-tight text-white">ตั๋วเข้าชม / ผลการจอง</p>
              </div>
              <span className="mt-0.5 rounded-md border border-gold-400/50 px-2 py-0.5 font-ui text-[11px] font-bold text-gold-200">
                {selections.length ? `${selections.length} รายการ` : 'ว่าง'}
              </span>
            </div>
          </div>

          <div className="border-t-2 border-dashed border-stone-200" />

          <div className="px-6 py-4">
            {empty ? (
              <div>
                <p className="font-serif text-sm font-bold text-ink">ตั๋วยังว่าง</p>
                <p className="mt-1 text-xs leading-relaxed text-stone-500">
                  เลือกกิจกรรมที่ต้องการทางซ้าย — ตั๋วใบนี้จะค่อย ๆ เติมราคาและจำนวนคนให้เห็นแบบเรียลไทม์
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {selections.map((s) => (
                  <div key={s.id} className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{s.event_title}</p>
                      <RoundLine date={s.date} label={s.label} start_time={s.start_time} end_time={s.end_time} className="font-ui text-xs text-stone-500" />
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-ui text-xs text-stone-500">{s.quantity} คน × {formatTHB(s.unit_price)}</p>
                      <p className="tnum font-ui text-sm font-bold text-ink">{formatTHB(s.unit_price * s.quantity)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-6 pb-2">
            {!empty && (
              <div className="border-t border-dashed border-stone-200 pt-3 text-xs">
                <p className="flex items-center justify-between font-ui text-stone-500">
                  <span>ผู้ร่วมเข้าชมทั้งหมด</span>
                  <span className="tnum font-bold text-ink">{totalVisitorCount} คน</span>
                </p>
                {preview && !isFetching && (
                  <>
                    {preview.member_discount > 0 && (
                      <p className="mt-1 flex items-center justify-between text-stone-500">
                        <span>ส่วนลดสมาชิก</span>
                        <span className="tnum font-semibold">-{formatTHB(preview.member_discount)}</span>
                      </p>
                    )}
                    {preview.coupon_discount > 0 && (
                      <p className="mt-1 flex items-center justify-between text-gold-700">
                        <span>คูปองส่วนลด</span>
                        <span className="tnum font-semibold">-{formatTHB(preview.coupon_discount)}</span>
                      </p>
                    )}
                    {preview.points_discount > 0 && (
                      <p className="mt-1 flex items-center justify-between text-gold-700">
                        <span>คะแนนสะสม</span>
                        <span className="tnum font-semibold">-{formatTHB(preview.points_discount)}</span>
                      </p>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="mt-4 flex items-end justify-between pb-4">
              <p className="font-serif text-sm text-stone-500">ยอดสุทธิ</p>
              <div className="text-right">
                <p className="tnum font-serif text-3xl font-bold text-primary-700">
                  {isFetching ? '…' : formatTHB(total)}
                </p>
                <p className="font-ui text-[10px] text-stone-400">ราคาคำนวณตามจำนวนคน</p>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 text-center font-ui text-[11px] leading-relaxed text-stone-400">
          ไม่มีการหักเงินจนกว่าจะกดยืนยันในขั้นชำระเงิน
        </p>
      </aside>
    );
  };

  return (
    <div className="container-museam max-w-6xl py-10 sm:py-14">
      <header className="mb-4 max-w-3xl">
        <p className="eyebrow text-gold-600">พิพิธภัณฑ์พระปกเกล้าเจ้าอยู่หัว · จองล่วงหน้า</p>
        <div className="mt-2 flex items-end gap-5">
          <h1 className="font-display text-4xl font-bold leading-none text-ink sm:text-5xl">ตั๋วเข้าชม</h1>
          <span className="mb-1 hidden h-px flex-1 bg-gradient-to-r from-gold-300 to-transparent sm:block" />
          <p className="mb-1 hidden text-sm text-stone-500 sm:block">ราคาต่อคน · ชำระผ่านเว็บ · รับ QR Code</p>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-stone-600">
          หน้าจองรวมทุกขั้นตอนไว้แก้ไขทีเดียว — เลือกกิจกรรม ระบุผู้ร่วม ใส่ข้อมูลติดต่อ แล้วยืนยัน
          ราคาและรายการจะสรุปที่บัตรด้านขวาให้เห็นเรียลไทม์
        </p>
      </header>

      {/* Stepper */}
      <ol className="mb-10 flex flex-wrap items-center gap-y-4">
        {STEP_LABELS.map((label, i) => {
          const state = i === stepIndex ? 'current' : i < stepIndex ? 'done' : 'todo';
          return (
            <li key={label} className="flex items-center">
              {i > 0 && <span className={`mx-4 h-px w-10 sm:w-14 ${i <= stepIndex ? 'bg-gold-400' : 'bg-stone-200'}`} />}
              <span className="flex items-center gap-2.5">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-ui text-sm font-bold ${
                  state === 'done' ? 'bg-gold-400 text-white' : state === 'current' ? 'bg-primary-600 text-white' : 'bg-stone-100 text-stone-400'
                }`}>
                  {state === 'done' ? '✓' : i + 1}
                </span>
                <span className={`font-serif text-sm font-semibold ${state === 'todo' ? 'text-stone-400' : 'text-ink'}`}>{label}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_370px]">
        <div>
          {step === 'activity' && (
            <Card className="overflow-hidden">
              {/* 1. ประเภทการจอง */}
              <section className="px-6 pt-8 sm:px-8">
                <SectionHead no="1" title="กำหนดประเภทการจอง" hint="เลือกแบบที่ตรงกับทริป ราคาคำนวณตามจำนวนคน" />
                <div className="grid gap-3 sm:grid-cols-3">
                  {BOOKING_TYPES.map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setBookingType(t.key)}
                      className={`relative rounded-default border p-4 text-left transition sm:p-5 ${
                        bookingType === t.key
                          ? 'border-primary-500 bg-primary-50 shadow-soft'
                          : 'border-stone-200 bg-white hover:border-primary-200'
                      }`}
                    >
                      {bookingType === t.key && (
                        <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">✓</span>
                      )}
                      <p className={`font-serif text-base font-bold ${bookingType === t.key ? 'text-primary-800' : 'text-ink'}`}>{t.name}</p>
                      <p className="mt-1 text-xs leading-relaxed text-stone-500">{t.desc}</p>
                    </button>
                  ))}
                </div>

                {bookingType === 'group' && (
                  <div className="mt-4 rounded-default border border-gold-300/70 bg-gold-50 p-4">
                    <Field label="ประเภทกลุ่ม">
                      <Select value={groupType} onChange={(e) => setGroupType(e.target.value)}>
                        <option value="school">โรงเรียน</option>
                        <option value="company">บริษัท</option>
                        <option value="government">หน่วยงานราชการ</option>
                        <option value="organization">องค์กร / อื่นๆ</option>
                      </Select>
                    </Field>
                    {groupType === 'organization' && (
                      <Field label="ชื่อคณะ / หน่วยงาน">
                        <input
                          type="text"
                          value={groupName}
                          onChange={(e) => setGroupName(e.target.value)}
                          placeholder="เช่น คณะกรรมการหมู่บ้าน, มูลนิธิ, ชมรม ..."
                          className="input-default"
                        />
                      </Field>
                    )}
                    <p className="mt-2 text-xs text-gold-800">การจองแบบกลุ่มต้องผ่านการอนุมัติจากเจ้าหน้าที่ก่อนชำระเงิน</p>
                  </div>
                )}
              </section>

              <Divider />

              {/* 2. */}
              <section className="px-6 sm:px-8">
                <SectionHead no="2" title="เลือกกิจกรรมและรอบ" hint="แสดงเฉพาะวันและรอบที่ยังมีที่นั่ง" />
                {selections.length === 0 && (
                  <div className="mb-4 rounded-default border border-dashed border-stone-300 bg-mist/70 px-4 py-3 text-sm text-stone-600">
                    ยังไม่มีรายการในบั๋ว — กด “เพิ่มกิจกรรม” ด้านล่างเพื่อเริ่ม
                  </div>
                )}
                <div className="space-y-3">
                  {selections.map((s) => (
                    <div key={s.id} className="flex flex-wrap items-center gap-4 rounded-default border border-stone-200 bg-white p-4">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink">{s.event_title}</p>
                        <RoundLine date={s.date} label={s.label} start_time={s.start_time} end_time={s.end_time} className="font-ui text-xs text-stone-500" />
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="tnum font-ui text-xs font-semibold text-ink">{formatTHB(s.unit_price)} / คน</span>
                          <Seats n={s.remaining} low={s.remaining <= 3} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isIndividual ? (
                          <span className="px-3 py-1.5 font-ui text-sm font-bold text-moss-700">1 คน</span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={s.quantity <= 1}
                              onClick={() => applyQuantity(s.id, s.quantity - 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-default border border-stone-200 text-lg text-stone-500 transition hover:border-primary-400 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              −
                            </button>
                            <span className="tnum w-16 text-center font-ui text-sm font-bold text-ink">{s.quantity} คน</span>
                            <button
                              type="button"
                              disabled={s.quantity >= s.remaining}
                              onClick={() => applyQuantity(s.id, s.quantity + 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-default border border-stone-200 text-lg text-stone-500 transition hover:border-primary-400 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              +
                            </button>
                          </>
                        )}
                      </div>
                      <button
                        className="text-stone-400 transition hover:text-primary-700"
                        onClick={() => setSelections((p) => p.filter((x) => x.id !== s.id))}
                      >🗑</button>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  {adding ? (
                    <div className="rounded-default border border-gold-300/60 bg-gold-50 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="font-serif text-base font-semibold text-gold-800">
                          {addingEventId ? 'เลือกรอบเข้าชม' : 'เลือกนิทรศการ / กิจกรรม'}
                        </p>
                        <div className="flex items-center gap-3">
                          {addingEventId && (
                            <button onClick={() => setAddingEventId(null)} className="text-xs text-gold-700 hover:text-ink">← เปลี่ยนกิจกรรม</button>
                          )}
                          <button onClick={() => { setAdding(false); setAddingEventId(null); }} className="text-xs text-stone-500 hover:text-ink">ปิด</button>
                        </div>
                      </div>
                      {!addingEventId ? (
                        availableEvents.some((ev) => ev.rounds.some((r) => !selections.some((s) => s.id === r.round_id))) ? (
                          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {availableEvents.filter((ev) => ev.rounds.some((r) => !selections.some((s) => s.id === r.round_id))).map((ev) => (
                              <button key={ev.event.id} onClick={() => setAddingEventId(ev.event.id)} className="rounded-default border border-gold-200 bg-white p-3 text-left text-sm transition hover:border-gold-400">
                                <p className="font-semibold text-ink">{ev.event.title}</p>
                                <p className="mt-1 font-ui text-xs text-stone-500">{ev.rounds.filter((r) => !selections.some((s) => s.id === r.round_id)).length} รอบเปิด</p>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-stone-500">ไม่มีรอบที่เหลือเลือกเพิ่มแล้ว</p>
                        )
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {(availableEvents.find((ev) => ev.event.id === addingEventId)?.rounds ?? []).filter((r) => !selections.some((s) => s.id === r.round_id)).map((r) => (
                            <button key={r.round_id} onClick={() => addSelection(r)} className="rounded-default border border-gold-200 bg-white p-3 text-left text-sm transition hover:border-gold-400">
                              <p className="font-semibold text-ink">{r.event_title}</p>
                              <RoundLine date={r.date} label={r.label} start_time={r.start_time} end_time={r.end_time} className="font-ui text-xs text-stone-500" />
                              <p className="mt-1 font-ui text-xs text-stone-600">{formatTHB(r.unit_price)} / คน</p>
                              <p className="mt-1"><Seats n={r.remaining} low={r.remaining <= 3} /></p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Button variant="soft" onClick={() => { setAdding(true); setAddingEventId(null); }}>+ เพิ่มกิจกรรมเพิ่มเติม</Button>
                  )}
                </div>
              </section>

              <Divider />

              {/* 3. */}
              <section className="px-6 sm:px-8">
<SectionHead
                  no="3"
                  title="ผู้ร่วมเข้าชม"
                  hint={
                    isIndividual
                      ? 'บุคคลทั่วไปจองตั๋วได้ 1 คน (ระบบล็อค)'
                      : 'รายชื่อจะเพิ่ม/ลดตามจำนวนคนที่เลือก ไม่เกินที่นั่งของรอบ'
                  }
                />

                {isIndividual ? (
                  <div className="rounded-default border border-gold-300/60 bg-gold-50 p-4">
                    <p className="text-sm font-semibold text-ink">ผู้เข้าร่วม 1 คน (ล็อก)</p>
                    <p className="mt-1 text-xs leading-relaxed text-gold-800">
                      ตั๋ว 1 ใบ เท่ากับ 1 QR Code — <span className="font-semibold">กรอกอีเมลที่รับตั๋วในส่วน “ข้อมูลติดต่อ” ด้านล่าง</span> ระบบจะส่งตั๋วและ QR ไปยังอีเมลนั้น
                    </p>
                  </div>
                ) : selections.length === 0 ? (
                  <p className="rounded-default bg-stone-50 px-3 py-2 text-sm text-stone-500">ยังไม่ได้เลือกกิจกรรม — รายชื่อจะแสดงที่นี่เมื่อเพิ่มกิจกรรมแล้ว</p>
                ) : (
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-ui text-sm text-stone-600">
                        ผู้ร่วมทั้งหมด <span className="tnum font-bold text-primary-700">{totalVisitorCount}</span> คน — คนแรกของทุกรอบคือผู้จองเอง ส่วนคนถัดไปจึงต้องเติมรายชื่อ
                      </p>
                      <div className="flex items-center gap-2">{selections.length > 0 && (
                        <span className="tnum font-ui text-xs text-stone-500">{selections.reduce((a, s) => a + s.guests.length, 0)} รายชื่อเพิ่มเติม</span>
                      )}</div>
                    </div>

                    <div className="rounded-default border border-dashed border-stone-300 bg-gold-50/60 p-4">
                      <p className="text-sm text-ink">ดาวน์โหลด template, กรอกรายชื่อ (ไม่รวมชื่อผู้จอง) แล้วอัปโหลดไฟล์ Excel กลับมา (รองรับ .xlsx/.xls สูงสุด 500 ราย)</p>
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <button onClick={handleDownloadTemplate} className="btn-outline text-sm">⬇ ดาวน์โหลด Template</button>
                        <label className="inline-flex cursor-pointer items-center justify-center rounded-default bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700">
                          📤 อัปโหลดรายชื่อ
                          <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleUploadExcel} />
                        </label>
                        {groupImporting && <span className="font-ui text-xs text-gold-800">กำลังอ่านไฟล์...</span>}
                      </div>
                    </div>

                    <div className="mt-3 space-y-3">
                      {selections.map((s) => (
                        <div key={s.id} className="rounded-default border border-stone-200 bg-white p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-ink">{s.event_title}</p>
                              <RoundLine date={s.date} label={s.label} start_time={s.start_time} end_time={s.end_time} className="font-ui text-xs text-stone-500" />
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-ui text-xs text-stone-600">
                                ผู้ร่วม <span className="tnum font-bold text-primary-700">{s.quantity}</span> คน
                              </span>
                              <button
                                type="button"
                                disabled={s.quantity <= 1}
                                onClick={() => applyQuantity(s.id, s.quantity - 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-default border border-stone-200 text-base text-stone-500 transition hover:border-primary-400 disabled:cursor-not-allowed disabled:opacity-30"
                              >−</button>
                              <button
                                type="button"
                                disabled={s.quantity >= s.remaining}
                                onClick={() => applyQuantity(s.id, s.quantity + 1)}
                                className="flex h-7 w-7 items-center justify-center rounded-default border border-stone-200 text-base text-stone-500 transition hover:border-primary-400 disabled:cursor-not-allowed disabled:opacity-30"
                              >+</button>
                            </div>
                          </div>

                          <div className="mt-3 space-y-2">
                            <div className="flex items-center gap-2 rounded-default bg-mist px-3 py-2">
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-600 text-[10px] font-bold text-white">1</span>
                              <p className="text-sm text-stone-600">
                                <span className="font-semibold text-ink">{contact.name || 'คุณ (ผู้จอง)'}</span>
                                <span className="text-xs text-stone-400"> · ผู้จองตั๋วคนแรกของรอบนี้ (ไม่ต้องกรอกซ้ำ)</span>
                              </p>
                            </div>

                            {s.guests.length === 0 && (
                              <p className="rounded-default bg-stone-50 px-3 py-2 text-xs text-stone-500">รอบนี้จองเพียงคนเดียว — เป็นตัวผู้จองเอง</p>
                            )}
                            {s.guests.map((g, i) => (
                              <div key={i} className="grid gap-2 sm:grid-cols-2">
                                <Input value={g.name} onChange={(e) => updateGuest(s.id, i, { name: e.target.value })} placeholder={`ชื่อผู้ร่วม ${i + 2}`} />
                                <div className="flex gap-2">
                                  <Input value={g.phone} onChange={(e) => updateGuest(s.id, i, { phone: e.target.value })} placeholder="โทรศัพท์" />
                                  <button
                                    type="button"
                                    onClick={() => applyQuantity(s.id, s.quantity - 1)}
                                    className="text-stone-400 transition hover:text-primary-700"
                                    aria-label={`ลบผู้ร่วม ${i + 2}`}
                                  >🗑</button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <Divider />

              {/* 4. */}
              <section className="px-6 pb-4 sm:px-8">
                <SectionHead no="4" title="ข้อมูลติดต่อและส่วนลด" hint="ใช้ในการยืนยันและแนบกับตั๋ว" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="ชื่อผู้ติดต่อ">
                    <Input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="ชื่อ-นามสกุล" />
                  </Field>
                  <Field label="เบอร์โทรศัพท์">
                    <Input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="08x-xxx-xxxx" />
                  </Field>
                  <Field label="อีเมลรับตั๋ว / QR Code" hint="ตั๋วและ QR Code จะถูกส่งไปยังอีเมลนี้เพียงช่องเดียว">
                    <Input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="you@example.com" />
                  </Field>
                  {isIndividual && contact.email !== '' && !contactEmailValid && (
                    <p className="mt-1 text-xs text-primary-700">กรุณากรอกอีเมลให้ถูกต้อง (เช่น you@example.com)</p>
                  )}
                  <Field label="คูปองส่วนลด">
                    <Input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="ใส่รหัสคูปอง" />
                  </Field>
                </div>
                <div className="mt-3">
                  <Field label="บันทึกเพิ่มเติม (ไม่บังคับ)">
                    <Textarea value={contact.note} onChange={(e) => setContact({ ...contact, note: e.target.value })} placeholder="ความต้องการพิเศษ" />
                  </Field>
                </div>
                {member && Number(member.total_points) > 0 && (
                  <label className="mt-4 flex items-center gap-3 rounded-default border border-gold-300/60 bg-gold-50 p-4">
                    <input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} className="h-4 w-4 accent-primary-600" />
                    <div>
                      <p className="text-sm font-semibold text-ink">ใช้คะแนนสะสมแทนส่วนลด</p>
                      <p className="font-ui text-xs text-stone-500">มี {member.total_points} คะแนน · 100 คะแนน เท่ากับ 10 บาท</p>
                    </div>
                  </label>
                )}
              </section>

              {/* CTA bar */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-stone-200 bg-mist/60 px-6 py-5 sm:px-8">
                <div>
                  <p className="font-serif text-sm font-semibold text-ink">
                    รวม {selections.length ? `${totalVisitorCount} คน` : '—'} ·{' '}
                    <span className="tnum font-ui text-primary-700">{isFetching ? '…' : formatTHB(preview?.total ?? subtotal)}</span>
                  </p>
                  {!canProceed ? (
                    <p className="mt-0.5 text-xs text-gold-800">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-gold-500" />
                      {blockedHint}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-stone-500">หลังยืนยัน จะนำไปสู่ขั้นตอนชำระเงิน</p>
                  )}
                </div>
                <Button className="min-w-[190px] !py-3 text-base font-bold" disabled={!canProceed} onClick={() => void createAndPay()}>
                  ยืนยันและดำเนินการต่อ
                </Button>
              </div>
            </Card>
          )}

          {step === 'payment' && createdBooking && (
            <Card className="overflow-hidden">
              <div className="border-b border-stone-200 bg-primary-50/70 px-6 py-5 sm:px-8">
                <p className="eyebrow text-primary-700">ขั้นตอนชำระเงิน</p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-ink">ยืนยันและชำระเงิน</h2>
              </div>

              <div className="space-y-5 px-6 py-6 sm:px-8">
                <div className="rounded-default border border-stone-200 bg-white p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500">เลขที่การจอง</span>
                    <span className="font-ui font-bold text-ink">{createdBooking.booking_no}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-stone-500">จำนวนบัตร</span>
                    <span className="tnum font-ui font-semibold text-ink">{totalVisitorCount} ใบ</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-dashed border-stone-200 pt-2">
                    <span className="text-stone-500">ยอดชำระ</span>
                    <span className="tnum font-serif text-lg font-bold text-primary-700">
                      {formatTHB(preview?.total ?? createdBooking.price?.total ?? 0)}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="mb-2 font-ui text-xs font-semibold uppercase tracking-wide text-stone-500">ช่องทางการชำระเงิน</p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {PAYMENT_METHODS.map((m) => {
                      const active = method === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setMethod(m.key)}
                          className={`relative rounded-default border-2 p-4 text-left transition ${
                            active ? 'border-primary-600 bg-primary-50/70 shadow-soft' : 'border-stone-200 bg-white hover:border-primary-300'
                          }`}
                        >
                          {active && (
                            <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">✓</span>
                          )}
                          <span className={`flex h-10 w-10 items-center justify-center rounded-default ${active ? 'bg-primary-600 text-white' : 'bg-primary-100 text-primary-700'}`}>
                            {m.icon}
                          </span>
                          <p className={`mt-3 text-sm font-bold ${active ? 'text-primary-800' : 'text-ink'}`}>{m.name}</p>
                          <p className="mt-0.5 font-ui text-xs leading-relaxed text-stone-500">{m.note}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Button variant="ghost" onClick={() => setStep('activity')}>← ย้อนกลับแก้ไข</Button>
                  <Button onClick={() => void handlePay()} className="min-w-[200px] !py-3 text-base font-bold">
                    ยืนยันและชำระเงิน
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {step === 'done' && createdBooking && (
            <Card className="overflow-hidden px-6 py-12 text-center sm:px-10">
              <span className="font-display text-5xl text-gold-600">ตั๋วพร้อม</span>
              {createdBooking.status === 'pending' ? (
                <>
                  <h2 className="mt-4 font-serif text-2xl font-bold text-ink">ส่งคำขอกลุ่มแล้วนะ</h2>
                  <p className="mt-2 text-stone-600">
                    เลขอ้างอิง <span className="font-ui font-bold text-ink">{createdBooking.booking_no}</span>
                  </p>
                  <p className="mt-1 text-stone-500">เจ้าหน้าที่จะตรวจสอบและอนุมัติภายใน 1 วันทำการ</p>
                </>
              ) : (
                <>
                  <h2 className="mt-4 font-serif text-2xl font-bold text-ink">ชำระเงินสำเร็จ</h2>
                  <p className="mt-2 text-stone-500">
                    การจอง <span className="font-ui font-bold text-ink">{createdBooking.booking_no}</span> ยืนยันแล้ว
                  </p>
                  <p className="mt-1 text-sm text-stone-500">นำ QR Code แสดงที่ทางเข้าเพื่อเช็คอิน (ส่งถึงอีเมลแล้ว)</p>
                  {paidResult?.tickets && (
                    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {paidResult.tickets.map((t, i) => (
                        <div key={i} className="rounded-2xl border border-stone-200 bg-white p-4 text-center">
                          {t.qr_image && <img src={t.qr_image} alt={`QR ${t.ticket_no}`} className="mx-auto h-48 w-48 rounded-xl border border-stone-200 bg-white p-2" />}
                          <p className="tnum mt-2 font-ui text-sm font-bold text-ink">{t.ticket_no}</p>
                          <p className="text-xs text-stone-500">{t.event_title}</p>
                          <button onClick={() => void handleDownloadPdf(t.id)} className="btn-soft mt-3 w-full text-xs">
                            ดาวน์โหลด PDF
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
              <div className="mt-8 flex justify-center gap-3">
                <Link to="/my-booking" className="btn-primary">ดูการจองของฉัน</Link>
                <Link to="/" className="btn-outline">กลับหน้าแรก</Link>
              </div>
            </Card>
          )}
        </div>

        {step !== 'done' && <Ticket />}
      </div>
    </div>
  );
}