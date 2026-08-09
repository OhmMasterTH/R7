import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { eventsApi } from '@/api';
import { SearchBox, Pagination, EmptyState } from '@/components/ui';
import { imageSrc, formatTHB, formatDate } from '@/utils/format';
import type { MuseumEvent } from '@/types';

function BrushIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m13 2-2 2 1.5 1.5L10 8l4 4 2.5-2.5L18 11l2-2c1-1 1-3-1-5-2-2-4-2-6 0Z" />
      <path d="M4 14c-1.5 1.5-2 5-1 6.5C6 18 8.5 16.5 10 15" />
    </svg>
  );
}

function PencilIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3Z" />
    </svg>
  );
}

function WorkshopTicket({ event, index }: { event: MuseumEvent; index: number }) {
  const path = `/workshops/${event.slug}`;
  const nextRound = event.rounds?.[0];
  const date = nextRound?.date ?? event.start_date;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay: (index % 3) * 0.08 }}
    >
      <Link to={path} className="group relative block rounded-2xl border border-clay-200/70 bg-white shadow-card transition duration-500 hover:-translate-y-1.5 hover:-rotate-1 hover:shadow-lift">
        <span className="pointer-events-none absolute -top-3 left-1/2 z-10 h-6 w-28 -translate-x-1/2 -rotate-3 rounded-sm bg-clay-300/80 shadow-sm" />
        <div className="relative overflow-hidden rounded-t-2xl bg-gradient-to-br from-linen to-clay-100">
          <div className="aspect-[4/3]">
            {event.image ? (
              <img src={imageSrc(event.image)} alt={event.title} className="h-full w-full object-contain transition duration-700 group-hover:scale-[1.04]" loading="lazy" />
            ) : null}
          </div>
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 font-ui text-xs font-bold text-clay-600 shadow-sm">
            <BrushIcon className="h-3.5 w-3.5" /> เวิร์กชอป
          </span>
          {date ? (
            <span className="absolute right-3 top-3 inline-flex items-center rounded-full bg-moss-600/90 px-2.5 py-1 font-ui text-xs font-semibold text-white shadow-sm">
              {formatDate(date)}
            </span>
          ) : null}
        </div>

        <div className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            {event.category ? (
              <span className="rounded-full border border-moss-400/40 bg-moss-100 px-2.5 py-0.5 font-ui text-[11px] font-semibold text-moss-700">{event.category}</span>
            ) : null}
            <span className="font-ui text-[11px] uppercase tracking-[0.2em] text-gray-400">{event.venue}</span>
          </div>
          <h3 className="mt-2 line-clamp-2 font-display text-lg font-bold leading-snug text-ink transition group-hover:text-clay-600">{event.title}</h3>
          {event.subtitle ? <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-500">{event.subtitle}</p> : null}
          <div className="mt-3 flex items-center gap-2 font-ui text-xs text-gray-500">
            <PencilIcon className="h-3.5 w-3.5 flex-none text-clay-500" />
            <span className="line-clamp-1">
              สอนโดย <b className="text-ink">{event.instructor ?? 'ทีมงานพิพิธภัณฑ์'}</b>
            </span>
          </div>
        </div>

        <div className="border-t-2 border-dashed border-clay-300/60" />
        <div className="flex items-center justify-between rounded-b-2xl bg-clay-500 px-4 py-3 text-white transition-colors duration-300 group-hover:bg-clay-600">
          <span className="font-ui text-sm font-bold">
            {formatTHB(event.price)} <span className="text-xs font-medium text-white/80">/ คน</span>
          </span>
          <span className="flex items-center gap-1 font-ui text-sm font-semibold">
            จองที่นั่ง <span aria-hidden>→</span>
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

export default function Workshops() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['events', 'workshop', page, search, category],
    queryFn: () => eventsApi.list({ type: 'workshop', page, limit: 9, search: search || undefined, category: category || undefined }),
  });

  const list = (data?.data ?? []) as MuseumEvent[];
  const cats = Array.from(new Set(list.map((e) => e.category).filter((c): c is string => !!c)));

  return (
    <div>
      <section className="relative overflow-hidden border-b border-clay-200 bg-linen">
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{ backgroundImage: 'radial-gradient(rgba(184,92,56,0.1) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-clay-400 via-gold-500 to-moss-500" />
        <div className="container-museam relative py-12 lg:py-16">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <p className="font-ui text-xs tracking-wide text-clay-700">
              <Link to="/" className="hover:text-clay-500">
                หน้าแรก
              </Link>
              <span className="mx-2 text-clay-400">/</span>
              <span className="text-ink/70">เวิร์กชอป</span>
            </p>

            <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
              <div>
                <div className="flex items-center gap-3">
                  <BrushIcon className="h-5 w-5 flex-none text-clay-500" />
                  <span className="font-display text-base font-bold tracking-wide text-clay-700">คลาสลงมือทำกับช่างฝีมือและศิลปิน</span>
                  <span className="flex-1 border-t-2 border-dashed border-clay-300" />
                </div>
                <h1 className="mt-3 font-display text-4xl font-bold text-ink sm:text-5xl">
                  เวิร์กชอป
                  <span className="relative ml-3 inline-block align-middle font-display text-3xl text-clay-500 sm:text-4xl">
                    ลงมือทำ
                    <span className="absolute inset-x-0 -bottom-1 h-2.5 -rotate-1 rounded-sm bg-clay-300/50" />
                  </span>
                </h1>
                <p className="mt-5 max-w-xl leading-relaxed text-gray-600">
                  ลงมือทำจริงกับช่างฝีมือและศิลปินผู้เชี่ยวชาญ สัมผัสเทคนิคและเรื่องราวเบื้องหลังงานช่างไทย
                  เพื่อประสบการณ์การเรียนรู้ที่จดจำไม่รู้ลืม
                </p>
                <div className="mt-6 max-w-sm">
                  <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="ค้นหาเวิร์กชอป…" />
                </div>
              </div>

              <div className="hidden justify-end lg:flex">
                <div className="relative h-48 w-56">
                  <span className="absolute left-0 top-8 h-28 w-28 -rotate-6 rounded-xl bg-clay-400/90 shadow-soft" />
                  <span className="absolute right-0 top-0 h-24 w-24 rotate-6 rounded-xl bg-moss-500/90 shadow-soft" />
                  <span className="absolute bottom-0 left-12 h-16 w-16 rotate-3 rounded-xl bg-gold-500/90 shadow-soft" />
                  <span className="font-display absolute -bottom-1 right-4 rotate-3 text-sm font-bold text-ink/50">จานสีช่างฝีมือ</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container-museam pb-16 pt-10">
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <span className="mr-1 font-display text-sm font-bold text-clay-700">คลาส</span>
          <button
            className={`rounded-full border-2 px-4 py-1.5 font-ui text-sm transition ${
              !category ? 'border-clay-500 bg-clay-500 text-white' : 'border-clay-300 bg-white text-clay-700 hover:border-clay-500'
            }`}
            onClick={() => { setCategory(''); setPage(1); }}
          >
            ทั้งหมด
          </button>
          {cats.map((c) => (
            <button
              key={c}
              className={`rounded-full border-2 px-4 py-1.5 font-ui text-sm transition ${
                category === c ? 'border-clay-500 bg-clay-500 text-white' : 'border-clay-300 bg-white text-clay-700 hover:border-clay-500'
              }`}
              onClick={() => { setCategory(c); setPage(1); }}
            >
              {c}
            </button>
          ))}
          {data ? <span className="ml-auto font-ui text-sm text-gray-500">พบ {data.meta.total} เวิร์กชอป</span> : null}
        </div>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-clay-200/70 bg-white shadow-card">
                <div className="aspect-[4/3] rounded-t-2xl bg-clay-100" />
                <div className="space-y-3 p-4">
                  <div className="h-4 w-24 rounded-sm bg-clay-100" />
                  <div className="h-6 w-3/4 rounded-sm bg-linen" />
                  <div className="h-4 w-1/2 rounded-sm bg-linen" />
                </div>
                <div className="h-12 rounded-b-2xl bg-clay-200" />
              </div>
            ))}
          </div>
        ) : list.length ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((e, i) => (
                <WorkshopTicket key={e.id} event={e} index={i} />
              ))}
            </div>
            <Pagination page={page} total={data.meta.total} limit={9} onChange={setPage} />
          </>
        ) : (
          <EmptyState icon="🎨" title="ไม่พบเวิร์กชอป" message="ลองค้นหาด้วยคำอื่นหรือเปลี่ยนคลาส" />
        )}
      </div>
    </div>
  );
}
