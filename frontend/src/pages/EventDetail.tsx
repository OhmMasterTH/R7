import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { eventsApi } from '@/api';
import { PageLoader } from '@/components/ui';
import { BookingCalendar } from '@/components/BookingCalendar';
import { formatTHB, formatTime, formatDate, imageSrc } from '@/utils/format';
import { track } from '@/utils/track';
import { useAuthStore } from '@/stores/auth';
import { Seal } from './Home';
import type { MuseumEvent } from '@/types';

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

export default function EventDetail() {
  const { slug } = useParams();
  const { data, isLoading } = useQuery({ queryKey: ['event', slug], queryFn: () => eventsApi.detail(slug!) });
  const [date, setDate] = useState<string>('');
  const [round, setRound] = useState<number | null>(null);
  const token = useAuthStore((s) => s.token);
  const navigate = useNavigate();

  const event: MuseumEvent = data?.data;

  const heroSrc = event?.banner ?? event?.image ?? null;
  const [ratio, setRatio] = useState<number>(4 / 3);

  useEffect(() => {
    setRatio(4 / 3);
  }, [heroSrc]);

  useEffect(() => {
    if (event?.slug) {
      track('view_event', { event_id: event.id, event_title: event.title, event_type: event.type }, { category: 'event' });
    }
  }, [event?.id, event?.slug]);

  const dates = useMemo(() => {
    if (!event?.rounds?.length) return [];
    const seen = new Set<string>();
    return event.rounds.filter((r) => {
      if (seen.has(r.date)) return false;
      seen.add(r.date);
      return r.date >= new Date().toISOString().slice(0, 10);
    });
  }, [event]);

  const roundsForDate = useMemo(() => event?.rounds?.filter((r) => r.date === date) ?? [], [event, date]);

  if (isLoading) return <PageLoader />;
  if (!event) return <PageLoader text="ไม่พบกิจกรรม" />;

  const isWorkshop = event.type === 'workshop';

  const book = () => {
    if (!token) {
      navigate('/login', { state: { from: `/events/${slug}` } });
      return;
    }
    if (!round) return;
    const qs = new URLSearchParams({ event: String(event.id), round: String(round), type: event.type });
    navigate(`/book?${qs.toString()}`);
  };

  return (
    <div>
      <section className="relative overflow-hidden border-b-2 border-gold-500/60 bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="container-museam relative py-12 lg:py-16">
          <p className="font-ui text-xs tracking-wide text-gold-200">
            <Link to="/" className="hover:text-gold-100">
              หน้าแรก
            </Link>
            <span className="mx-2 text-gold-500/70">/</span>
            <Link to={isWorkshop ? '/workshops' : event.exhibition_kind === 'special' ? '/exhibitions?tab=special' : '/exhibitions'} className="hover:text-gold-100">
              {isWorkshop ? 'เวิร์กชอป' : event.exhibition_kind === 'special' ? 'นิทรรศการพิเศษ' : 'นิทรรศการ'}
            </Link>
            <span className="mx-2 text-gold-500/70">/</span>
            <span className="text-primary-100">{event.title}</span>
          </p>

          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mx-auto w-full max-w-md lg:max-w-none"
            >
              <div className="relative rounded-[3px] bg-[#fdf9ee] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
                <div className="pointer-events-none absolute inset-1.5 rounded-[2px] ring-1 ring-gold-500/30" />
                <div className="pointer-events-none absolute inset-2.5 rounded-[2px] ring-1 ring-gold-500/50" />
                <div
                  className="relative overflow-hidden rounded-[2px] bg-gradient-to-br from-primary-200 to-gold-100"
                  style={{ aspectRatio: ratio, transition: 'aspect-ratio 0.6s cubic-bezier(0.4,0,0.2,1)' }}
                >
                  {heroSrc ? (
                    <img
                      key={heroSrc}
                      src={imageSrc(heroSrc)}
                      alt={event.title}
                      onLoad={(e) => {
                        const r = e.currentTarget.naturalWidth / Math.max(1, e.currentTarget.naturalHeight);
                        if (r > 0.2 && r < 5) setRatio(r);
                      }}
                      className="absolute inset-0 h-full w-full object-contain"
                    />
                  ) : null}
                  <span className="badge absolute left-3 top-3 bg-primary-900/75 text-gold-200 backdrop-blur-sm">
                    {isWorkshop ? 'เวิร์กชอป' : event.exhibition_kind === 'special' ? 'นิทรรศการพิเศษ' : 'นิทรรศการถาวร'}
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.18 }}>
              <div className="flex items-center gap-3">
                <Seal className="h-4 w-4 text-gold-400" />
                <span className="font-ui text-[11px] uppercase tracking-[0.3em] text-gold-300">
                  {isWorkshop ? 'กิจกรรมลงมือทำ' : event.exhibition_kind === 'special' ? 'นิทรรศการชั่วคราว' : 'นิทรรศการถาวร'}
                </span>
                <span className="rule-gold flex-1 opacity-80" />
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold leading-snug text-white sm:text-4xl lg:text-5xl">{event.title}</h1>
              {event.subtitle ? <p className="mt-4 max-w-2xl leading-relaxed text-primary-100">{event.subtitle}</p> : null}

              <div className="mt-6 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-white/5 px-3 py-1.5 font-ui text-xs text-gold-200">
                  สถานที่ {event.venue ?? '-'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-white/5 px-3 py-1.5 font-ui text-xs text-gold-200">
                  ราคา {formatTHB(event.price)} บาท
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-white/5 px-3 py-1.5 font-ui text-xs text-gold-200">
                  ความจุ {event.capacity} ที่ / รอบ
                </span>
                {event.start_date && event.end_date ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-white/5 px-3 py-1.5 font-ui text-xs text-gold-200">
                    จัดแสดง {formatDate(event.start_date)} – {formatDate(event.end_date)}
                  </span>
                ) : null}
                {event.instructor ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/40 bg-white/5 px-3 py-1.5 font-ui text-xs text-gold-200">
                    วิทยากร {event.instructor}
                  </span>
                ) : null}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button onClick={() => scrollToId('booking-card')} className="btn-gold">
                  จองบัตรเข้าชม <span aria-hidden>→</span>
                </button>
                {dates.length === 0 ? (
                  <span className="font-ui text-xs text-gold-200/70">ยังไม่มีรอบว่างสำหรับการจองในขณะนี้</span>
                ) : null}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="container-museam grid gap-10 py-12 lg:grid-cols-3 lg:gap-8">
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center gap-3">
            <Seal className="h-4 w-4 text-gold-500" />
            <span className="font-ui text-[11px] uppercase tracking-[0.3em] text-primary-700">รายละเอียด</span>
            <span className="rule-gold flex-1" />
          </div>
          <p className="max-w-3xl leading-relaxed text-gray-600">{event.description ?? 'อยู่ระหว่างการจัดทำรายละเอียด'}</p>

          <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <div className="rounded-xl border border-gold-100 bg-white p-4 shadow-soft">
              <dt className="font-ui text-[11px] uppercase tracking-wider text-gray-400">ประเภท</dt>
              <dd className="mt-1 font-bold text-ink">
                {isWorkshop ? 'เวิร์กชอป' : event.exhibition_kind === 'special' ? 'นิทรรศการพิเศษ' : 'นิทรรศการถาวร'}
              </dd>
            </div>
            <div className="rounded-xl border border-gold-100 bg-white p-4 shadow-soft">
              <dt className="font-ui text-[11px] uppercase tracking-wider text-gray-400">สถานที่</dt>
              <dd className="mt-1 font-bold text-ink">{event.venue ?? '-'}</dd>
            </div>
            <div className="rounded-xl border border-gold-100 bg-white p-4 shadow-soft">
              <dt className="font-ui text-[11px] uppercase tracking-wider text-gray-400">ราคา</dt>
              <dd className="mt-1 font-bold text-primary-600">{formatTHB(event.price)} / คน</dd>
            </div>
            <div className="rounded-xl border border-gold-100 bg-white p-4 shadow-soft">
              <dt className="font-ui text-[11px] uppercase tracking-wider text-gray-400">ความจุ</dt>
              <dd className="mt-1 font-bold text-ink">{event.capacity} คน / รอบ</dd>
            </div>
            {event.category ? (
              <div className="rounded-xl border border-gold-100 bg-white p-4 shadow-soft">
                <dt className="font-ui text-[11px] uppercase tracking-wider text-gray-400">หมวดหมู่</dt>
                <dd className="mt-1 font-bold text-ink">{event.category}</dd>
              </div>
            ) : null}
            {event.instructor ? (
              <div className="rounded-xl border border-gold-100 bg-white p-4 shadow-soft">
                <dt className="font-ui text-[11px] uppercase tracking-wider text-gray-400">วิทยากร</dt>
                <dd className="mt-1 font-bold text-ink">{event.instructor}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div>
          <div id="booking-card" className="sticky top-20 scroll-mt-24 rounded-2xl border border-gold-500/25 bg-white p-5 shadow-soft">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 rounded-t-2xl bg-gradient-to-r from-gold-500/0 via-gold-500 to-gold-500/0" />
            <div className="flex items-center gap-2">
              <Seal className="h-4 w-4 text-gold-500" />
              <h3 className="font-display text-lg font-bold text-ink">เลือกวันและรอบ</h3>
            </div>
            {dates.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">ยังไม่มีรอบว่างสำหรับการจอง</p>
            ) : (
              <>
                <BookingCalendar dates={dates} selectedDate={date} onSelect={(d) => { setDate(d); setRound(null); }} />
                {date && (
                  <div className="mt-4 space-y-2">
                    <p className="font-ui text-xs font-bold uppercase tracking-widest text-gray-400">เลือกรอบ</p>
                    {roundsForDate.map((r) => {
                      const remaining = Math.max(0, r.capacity - r.booked);
                      const full = remaining === 0;
                      return (
                        <button
                          key={r.id}
                          disabled={full}
                          onClick={() => setRound(r.id)}
                          className={`flex w-full items-center justify-between rounded-default border px-4 py-3 text-left transition ${round === r.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-primary-200'} ${full ? 'cursor-not-allowed opacity-50' : ''}`}
                        >
                          <div>
                            <p className="font-semibold text-ink">{r.label ?? formatTime(r.start_time)}</p>
                            <p className="text-xs text-gray-400">{formatTime(r.start_time)} - {formatTime(r.end_time)}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-primary-600">{formatTHB(r.price)}</p>
                            <p className="text-xs text-gray-400">{full ? 'เต็ม' : `เหลือ ${remaining} ที่`}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                <button className="btn btn-gold mt-5 w-full" disabled={!round} onClick={book}>
                  จองเลย
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
