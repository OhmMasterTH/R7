import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { eventsApi } from '@/api';
import { PageLoader, SearchBox, Pagination, EmptyState } from '@/components/ui';
import { imageSrc, formatTHB, formatDate } from '@/utils/format';
import { Seal } from './Home';
import type { MuseumEvent } from '@/types';

function HallRow({ event, index }: { event: MuseumEvent; index: number }) {
  const path = `/events/${event.slug}`;
  const reversed = index % 2 === 1;
  const nextRound = event.rounds?.[0];

  return (
    <motion.div
      id={`hall-${index + 1}`}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.55 }}
      className="grid scroll-mt-24 items-center gap-8 lg:grid-cols-2 lg:gap-16"
    >
      <div className={`relative ${reversed ? 'lg:order-2' : ''}`}>
        <Link to={path} className="group block">
          <div className="relative rounded-[3px] bg-[#fdf9ee] p-2 shadow-soft transition duration-500 group-hover:-translate-y-1">
            <div className="pointer-events-none absolute inset-1.5 rounded-[2px] ring-1 ring-gold-500/30" />
            <div className="pointer-events-none absolute inset-2.5 rounded-[2px] ring-1 ring-gold-500/50" />
            <div className="relative overflow-hidden rounded-[2px] bg-gradient-to-br from-primary-200 to-gold-100">
              <div className="aspect-[16/11]">
                {event.image ? (
                  <img src={imageSrc(event.image)} alt={event.title} className="h-full w-full object-contain transition duration-700 group-hover:scale-[1.03]" loading="lazy" />
                ) : null}
              </div>
              <span className="badge absolute left-3 top-3 bg-primary-900/75 text-gold-200 backdrop-blur-sm">นิทรรศการถาวร</span>
            </div>
          </div>
        </Link>
      </div>

      <div className={`relative ${reversed ? 'lg:order-1' : ''}`}>
        <p className="relative font-ui text-[11px] uppercase tracking-[0.3em] text-primary-700">
          {event.category}
        </p>
        <h2 className="relative mt-3 max-w-xl font-display text-2xl font-bold leading-snug text-ink sm:text-3xl">
          <Link to={path} className="transition hover:text-primary-600">
            {event.title}
          </Link>
        </h2>
        {event.subtitle ? <p className="relative mt-3 max-w-xl leading-relaxed text-gray-600">{event.subtitle}</p> : null}
        <div className="relative mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gold-500/25 pt-5">
          <span className="font-ui text-sm text-gray-500">
            ราคา <b className="text-primary-600">{formatTHB(event.price)}</b> บาท
          </span>
          <span className="hidden h-4 w-px bg-gray-300 sm:block" />
          <span className="font-ui text-sm text-gray-500">ความจุ {event.capacity} ที่</span>
          {nextRound?.date ? (
            <>
              <span className="hidden h-4 w-px bg-gray-300 sm:block" />
              <span className="font-ui text-sm text-gray-500">รอบถัดไป {formatDate(nextRound.date)}</span>
            </>
          ) : null}
          <Link to={path} className="btn-gold ml-auto">
            จองบัตรเข้าชม
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

function SpecialRow({ event, index }: { event: MuseumEvent; index: number }) {
  const path = `/events/${event.slug}`;
  const reversed = index % 2 === 1;
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.55 }}
      className="grid scroll-mt-24 items-center gap-8 lg:grid-cols-2 lg:gap-16"
    >
      <div className={`relative ${reversed ? 'lg:order-2' : ''}`}>
        <Link to={path} className="group block">
          <div className="relative rounded-[3px] bg-[#fdf9ee] p-2 shadow-soft transition duration-500 group-hover:-translate-y-1">
            <div className="pointer-events-none absolute inset-1.5 rounded-[2px] ring-1 ring-gold-500/30" />
            <div className="pointer-events-none absolute inset-2.5 rounded-[2px] ring-1 ring-gold-500/50" />
            <div className="relative overflow-hidden rounded-[2px] bg-gradient-to-br from-primary-200 to-gold-100">
              <div className="aspect-[16/11]">
                {event.image ? (
                  <img src={imageSrc(event.image)} alt={event.title} className="h-full w-full object-contain transition duration-700 group-hover:scale-[1.03]" loading="lazy" />
                ) : null}
              </div>
              <span className="badge absolute left-3 top-3 bg-primary-900/75 text-gold-200 backdrop-blur-sm">นิทรรศการพิเศษ</span>
            </div>
          </div>
        </Link>
      </div>

      <div className={`relative ${reversed ? 'lg:order-1' : ''}`}>
        <p className="relative font-ui text-[11px] uppercase tracking-[0.3em] text-primary-700">
          {event.start_date && event.end_date ? `จัดแสดง ${formatDate(event.start_date)} – ${formatDate(event.end_date)}` : event.category}
        </p>
        <h2 className="relative mt-3 max-w-xl font-display text-2xl font-bold leading-snug text-ink sm:text-3xl">
          <Link to={path} className="transition hover:text-primary-600">
            {event.title}
          </Link>
        </h2>
        {event.subtitle ? <p className="relative mt-3 max-w-xl leading-relaxed text-gray-600">{event.subtitle}</p> : null}
        <div className="relative mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gold-500/25 pt-5">
          <span className="font-ui text-sm text-gray-500">
            ราคา <b className="text-primary-600">{formatTHB(event.price)}</b> บาท
          </span>
          <span className="hidden h-4 w-px bg-gray-300 sm:block" />
          <span className="font-ui text-sm text-gray-500">ความจุ {event.capacity} ที่</span>
          <Link to={path} className="btn-gold ml-auto">
            จองบัตรเข้าชม
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export default function Exhibitions() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'special' ? 'special' : 'permanent';
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const isSpecial = tab === 'special';

  const { data, isLoading } = useQuery({
    queryKey: ['events', 'exhibition', tab, page, search, category],
    queryFn: () => eventsApi.list({ type: 'exhibition', exhibition_kind: tab, page, limit: 9, search: search || undefined, category: category || undefined }),
  });
  const { data: cats } = useQuery({ queryKey: ['event-cats'], queryFn: () => eventsApi.categories() });

  const list = (data?.data ?? []) as MuseumEvent[];

  const switchTab = (t: 'permanent' | 'special') => {
    setSearchParams(t === 'special' ? { tab: 'special' } : {});
    setPage(1);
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
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <p className="font-ui text-xs tracking-wide text-gold-200">
              <Link to="/" className="hover:text-gold-100">
                หน้าแรก
              </Link>
              <span className="mx-2 text-gold-500/70">/</span>
              <span className="text-primary-100">นิทรรศการ</span>
            </p>
            <div className="mt-5 flex items-center gap-3">
              <Seal className="h-4 w-4 text-gold-400" />
              <span className="font-ui text-[11px] uppercase tracking-[0.3em] text-gold-300">
                {isSpecial ? 'นิทรรศการชั่วคราว' : 'นิทรรศการถาวร'}
              </span>
              <span className="rule-gold flex-1 opacity-80" />
            </div>
            <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">
                  {isSpecial ? 'นิทรรศการพิเศษ' : 'นิทรรศการถาวร'}
                </h1>
                <p className="mt-4 max-w-2xl text-primary-100">
                  {isSpecial
                    ? 'นิทรรศการหมุนเวียนที่จัดแสดงในช่วงเวลาจำกัด พลาดแล้วต้องรอรอบใหม่'
                    : 'สำรวจเรื่องราวของพระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัวและสมเด็จพระนางเจ้ารำไพพรรณี ผ่านนิทรรศการถาวร ๔ รายการ เปิดให้ชมทุกวันอังคาร – อาทิตย์ เวลา 09:00 – 17:00 น.'}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container-museam pb-16 pt-10">
        <div className="mb-8 flex gap-2 rounded-xl border border-gold-500/30 bg-white p-1.5 sm:w-fit">
          <button
            onClick={() => switchTab('permanent')}
            className={`flex-1 rounded-lg px-5 py-2.5 font-ui text-sm font-semibold transition sm:flex-none ${!isSpecial ? 'bg-primary-800 text-gold-100 shadow-sm' : 'text-gray-500 hover:text-primary-700'}`}
          >
            นิทรรศการถาวร
          </button>
          <button
            onClick={() => switchTab('special')}
            className={`flex-1 rounded-lg px-5 py-2.5 font-ui text-sm font-semibold transition sm:flex-none ${isSpecial ? 'bg-primary-800 text-gold-100 shadow-sm' : 'text-gray-500 hover:text-primary-700'}`}
          >
            นิทรรศการพิเศษ
          </button>
        </div>

        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-ui text-xs uppercase tracking-[0.25em] text-gray-400">หมวดหมู่</span>
            <button
              className={`rounded-full border px-4 py-1.5 font-ui text-sm transition ${
                !category ? 'border-primary-500 bg-primary-500 text-white' : 'border-gold-500/40 bg-white text-gray-600 hover:border-primary-400'
              }`}
              onClick={() => {
                setCategory('');
                setPage(1);
              }}
            >
              ทั้งหมด
            </button>
            {cats?.data?.map((c: string) => (
              <button
                key={c}
                className={`rounded-full border px-4 py-1.5 font-ui text-sm transition ${
                  category === c ? 'border-primary-500 bg-primary-500 text-white' : 'border-gold-500/40 bg-white text-gray-600 hover:border-primary-400'
                }`}
                onClick={() => {
                  setCategory(c);
                  setPage(1);
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4">
            {data ? <span className="font-ui text-sm text-gray-500">พบ {data.meta.total} รายการ</span> : null}
            <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="ค้นหานิทรรศการ…" />
          </div>
        </div>

        {isLoading ? (
          <div className="animate-pulse space-y-16">
            {[0, 1].map((i) => (
              <div key={i} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
                <div className="rounded-[3px] bg-white p-2 shadow-soft">
                  <div className="aspect-[16/11] rounded-[2px] bg-primary-100" />
                </div>
                <div className="space-y-4">
                  <div className="h-4 w-32 rounded-sm bg-gold-200" />
                  <div className="h-9 w-3/4 rounded-sm bg-primary-100" />
                  <div className="h-4 w-2/3 rounded-sm bg-gray-100" />
                  <div className="h-12 w-40 rounded-sm bg-gold-200" />
                </div>
              </div>
            ))}
          </div>
        ) : list.length ? (
          <>
            <div className="space-y-16 lg:space-y-24">
              {list.map((e, i) =>
                isSpecial ? <SpecialRow key={e.id} event={e} index={i} /> : <HallRow key={e.id} event={e} index={i} />
              )}
            </div>
            <Pagination page={page} total={data.meta.total} limit={9} onChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon="🖼"
            title="ไม่พบนิทรรศการ"
            message={search || category ? 'ลองค้นหาด้วยคำอื่นหรือเปลี่ยนหมวดหมู่' : 'ยังไม่มีนิทรรศการในขณะนี้'}
          />
        )}
      </div>
    </div>
  );
}
