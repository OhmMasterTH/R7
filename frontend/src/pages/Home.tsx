import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { eventsApi, shopApi, newsApi, settingsApi } from '@/api';
import { SkeletonCard } from '@/components/ui';
import { useCartStore } from '@/stores/cart';
import { useToast } from '@/components/toast';
import { imageSrc, formatTHB, formatDate } from '@/utils/format';
import type { MuseumEvent, Product } from '@/types';

type NewsItem = { id: number; title: string; summary: string | null; image: string | null; published_at: string | null; slug: string | null };

export default function Home() {
  const { data: exhibitions } = useQuery({ queryKey: ['events', 'exhibition'], queryFn: () => eventsApi.list({ type: 'exhibition', limit: 4 }) });
  const { data: workshops } = useQuery({ queryKey: ['events', 'workshop'], queryFn: () => eventsApi.list({ type: 'workshop', limit: 3 }) });
  const { data: products } = useQuery({ queryKey: ['shop', 'featured'], queryFn: () => shopApi.products({ limit: 4 }) });
  const { data: news } = useQuery({ queryKey: ['news'], queryFn: () => newsApi.list() });
  const { data: profile } = useQuery({ queryKey: ['profile'], queryFn: () => settingsApi.profile() });

  const p = profile?.data;
  const exList = exhibitions?.data ?? [];
  const hallList = [...exList].sort((a, b) => a.id - b.id);

  return (
    <div>
      <Hero name={p?.name} tagline={p?.tagline} description={p?.description} />

      {/* Permanent exhibitions — floor hall guide */}
      <section className="relative overflow-hidden bg-primary-900 py-20 lg:py-24">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundImage: 'radial-gradient(1100px 480px at 12% -8%, rgba(201,162,39,0.09), transparent 60%)' }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />

        <div className="container-museam relative">
          <div className="mb-3 flex items-center gap-3">
            <Seal className="h-4 w-4 text-gold-400" />
            <span className="font-ui text-[11px] uppercase tracking-[0.3em] text-gold-300">คู่มือชมนิทรรศการถาวร</span>
            <span className="rule-gold flex-1 opacity-80" />
          </div>
          <div className="mb-12 flex items-end justify-between gap-4 lg:mb-16">
            <div>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl lg:text-5xl">นิทรรศการถาวร</h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-primary-100/75">
                จัดแสดงถาวร ณ อาคารกรมโยธาธิการเดิม เปิดให้ชมทุกวันอังคาร – อาทิตย์ เวลา 09:00 – 17:00 น.
              </p>
            </div>
            <Link to="/exhibitions" className="hidden flex-none font-ui text-sm font-semibold text-gold-300 transition hover:text-gold-200 sm:block">
              ดูนิทรรศการทั้งหมด →
            </Link>
          </div>

          {hallList.length > 0 ? (
            <div className="grid gap-14 lg:grid-cols-[1.12fr_1fr] lg:gap-20">
              <ExhibitionStage halls={hallList} />
            </div>
          ) : (
            <div className="grid gap-14 lg:grid-cols-[1.12fr_1fr] lg:gap-20">
              <div className="animate-pulse">
                <div className="rounded-[3px] bg-[#fdf9ee] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
                  <div className="aspect-[5/6] overflow-hidden rounded-[2px] bg-primary-800/60" />
                </div>
                <div className="mt-6 h-4 w-2/3 rounded-sm bg-gold-500/20" />
                <div className="mt-3 h-8 w-1/2 rounded-sm bg-white/10" />
              </div>
              <div className="flex flex-col justify-between gap-10">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="flex items-center gap-5">
                      <div className="w-20 flex-none rounded-sm bg-[#fdf9ee] p-1.5">
                        <div className="aspect-square rounded-[2px] bg-primary-800/60" />
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-16 rounded-sm bg-gold-500/20" />
                        <div className="h-5 w-3/4 rounded-sm bg-white/10" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Workshops */}
      <section className="relative border-y border-gold-500/20 bg-paper/70">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/60 to-transparent" />
        <Section title="เวิร์กชอปยอดนิยม" to="/workshops" action="ดูเวิร์กชอปทั้งหมด" eyebrow="กิจกรรมลงมือทำ">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {workshops ? workshops.data.map((e: MuseumEvent, i: number) => <WorkshopCard key={e.id} event={e} index={i} />) : [0, 1, 2].map((i) => <SkeletonCard key={i} />)}
          </div>
        </Section>
      </section>

      {/* Shop */}
      <Section title="ของที่ระลึกจากร้านพิพิธภัณฑ์" to="/shop" action="ช้อปทั้งหมด" eyebrow="ร้านของที่ระลึก">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {products ? products.data.map((pdt: Product, i: number) => <ShopCard key={pdt.id} product={pdt} index={i} />) : [0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      </Section>

      {/* Membership CTA */}
      <section className="relative overflow-hidden bg-primary-900 py-20">
        <Seal className="pointer-events-none absolute -right-12 -top-12 h-72 w-72 text-gold-500/5" />
        <Seal className="pointer-events-none absolute -bottom-16 -left-10 h-64 w-64 text-gold-500/5" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />

        <div className="container-museam relative">
          <div className="relative overflow-hidden rounded-3xl border border-gold-400/25 bg-gradient-to-br from-primary-800 via-primary-900 to-primary-800 px-6 py-12 sm:px-12">
            <div className="pointer-events-none absolute inset-2.5 rounded-2xl border border-gold-400/15" />
            <div className="relative grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <Seal className="h-4 w-4 text-gold-300" />
                  <span className="font-ui text-[11px] uppercase tracking-[0.3em] text-gold-300">สิทธิพิเศษสำหรับสมาชิก</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-white sm:text-4xl">เป็นสมาชิก รับสิทธิพิเศษมากมาย</h2>
                <p className="mt-3 max-w-lg text-primary-100">สะสมคะแนนทุกครั้งที่เข้าชมและซื้อสินค้า พร้อมรับส่วนลดและสิทธิ์ก่อนใครในทุกกิจกรรม</p>
                <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {['ส่วนลดค่าเข้าชมและสินค้า', 'คะแนนสะสมแลกสิทธิ์', 'จองสิทธิ์ก่อนใคร', 'ข่าวสารและกิจกรรมพิเศษ'].map((b) => (
                    <li key={b} className="flex items-center gap-3">
                      <Seal className="h-4 w-4 flex-none text-gold-400" />
                      <span className="text-sm text-gold-100">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col items-start gap-4 lg:items-end">
                <Link to="/register" className="btn-gold text-base">สมัครสมาชิกฟรี</Link>
                <p className="font-ui text-xs text-gold-200/60">เริ่มสะสมคะแนนได้ตั้งแต่วันแรกที่เข้าชม</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* News */}
      <Section title="ข่าวสารล่าสุด" to="/news" action="ข่าวทั้งหมด" eyebrow="ประกาศจากพิพิธภัณฑ์">
        <div className="grid gap-6 md:grid-cols-3">
          {news ? news.data.slice(0, 3).map((n: NewsItem, i: number) => <NewsCard key={n.id} item={n} index={i} />) : [0, 1, 2].map((i) => <SkeletonCard key={i} />)}
        </div>
      </Section>
    </div>
  );
}

function Hero({ name, tagline, description }: { name?: string; tagline?: string; description?: string }) {
  const reduce = useReducedMotion();
  const seal = reduce ? { scale: 1 } : { scale: [0.4, 1.12, 1] };

  return (
    <section className="relative flex min-h-[560px] items-center overflow-hidden border-b-2 border-gold-500/60 lg:min-h-[640px]">
      {reduce ? (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: 'url(/images/banner-poster.jpg)' }}
          role="img"
          aria-label="ภาพยนตร์แนะนำพิพิธภัณฑ์"
        />
      ) : (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/images/banner-poster.jpg"
          className="absolute inset-0 h-full w-full object-cover"
          aria-hidden="true"
        >
          <source src="/videos/banner1.mp4" type="video/mp4" />
        </video>
      )}

      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-black/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-primary-900/90 via-primary-900/25 to-black/40" />

      <div className="pointer-events-none absolute inset-4 border border-gold-400/35 sm:inset-6" />
      <div className="pointer-events-none absolute inset-7 hidden border border-gold-300/15 sm:block" />

      <div className="pointer-events-none absolute inset-y-0 left-8 hidden items-center lg:flex">
        <span className="text-vertical font-ui text-[11px] tracking-[0.45em] text-gold-200/70">อาคารกรมโยธาธิการเดิม · ผ่านฟ้าลีลาศ · กรุงเทพมหานคร</span>
      </div>

      <div className="container-museam relative py-24 lg:py-28 lg:pl-20">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="flex items-center gap-4">
            <motion.span animate={seal} transition={{ duration: 0.7, ease: 'easeOut' }} className="inline-flex">
              <Seal className="h-12 w-12 text-gold-300 drop-shadow-[0_2px_12px_rgba(201,162,39,0.45)]" />
            </motion.span>
            <div>
              <p className="font-ui text-[11px] uppercase tracking-[0.35em] text-gold-200">สถาบันพระปกเกล้า</p>
              <p className="font-serif text-lg font-semibold leading-snug text-white">{name ?? 'พิพิธภัณฑ์พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว'}</p>
            </div>
          </div>

          <div className="rule-gold mt-8 max-w-2xl border-gold-400/70" />

          <p className="mt-8 font-ui text-xs uppercase tracking-[0.3em] text-gold-300">{tagline ?? 'เฉลิมพระเกียรติและรำลึกถึงรัชกาลที่ ๗'}</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.55)] sm:text-6xl">
            รำลึกถึงราชัน
            <span className="block text-gold-200">ผู้ทรงธรรมแห่งกรุงรัตนโกสินทร์</span>
          </h1>
          <p className="mt-5 max-w-xl text-white/80">{description ?? 'ชมพระราชประวัติ ข้าวของเครื่องใช้ส่วนพระองค์ และจดหมายเหตุ ณ อาคารกรมโยธาธิการเดิม ผ่านฟ้าลีลาศ'}</p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/exhibitions" className="btn-gold">
              จองบัตรเข้าชมนิทรรศการ
            </Link>
            <Link to="/workshops" className="btn border border-white/60 text-white hover:bg-white/10">
              เวิร์กชอป
            </Link>
          </div>

          <div className="mt-11 flex flex-wrap items-center gap-x-6 gap-y-2 font-ui text-xs tracking-wide text-white/70">
            <span>เปิดอังคาร - อาทิตย์ · 09:00 - 17:00</span>
            <span className="hidden text-gold-400 sm:inline">·</span>
            <span>นิทรรศการถาวร</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function WorkshopCard({ event, index }: { event: MuseumEvent; index: number }) {
  const nextRound = event.rounds?.[0];
  const path = `/workshops/${event.slug}`;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      className="h-full"
    >
      <Link to={path} className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gold-100 bg-white shadow-card transition duration-500 hover:-translate-y-1 hover:shadow-lift">
        <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-gold-500/0 via-gold-500/90 to-gold-500/0" />
        <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary-50 to-gold-50">
          {event.image ? (
            <img src={imageSrc(event.image)} alt={event.title} className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]" loading="lazy" />
          ) : null}
          <span className="badge absolute left-3 top-3 bg-primary-900/75 text-gold-200 backdrop-blur-sm">เวิร์กชอป</span>
          {nextRound?.date && (
            <span className="badge absolute bottom-3 left-3 bg-white/90 text-primary-700 backdrop-blur-sm">
              {formatDate(nextRound.date)}
            </span>
          )}
        </div>
        <div className="relative flex flex-1 flex-col p-5">
          <span className="font-ui text-[10px] uppercase tracking-[0.25em] text-gold-600">{event.category ?? 'กิจกรรม'}</span>
          <h3 className="mt-1 line-clamp-1 font-bold text-ink transition group-hover:text-primary-600">{event.title}</h3>
          {event.instructor && <p className="mt-0.5 font-ui text-xs text-gray-400">วิทยากร · {event.instructor}</p>}
          <p className="mt-1 line-clamp-2 flex-1 text-sm text-gray-500">{event.subtitle}</p>
          <div className="mt-4 flex items-center justify-between border-t border-gold-100 bg-mist/70 px-5 py-3 -mx-5 -mb-5">
            <span className="text-sm font-bold text-primary-600">
              {formatTHB(event.price)} <span className="font-normal text-gray-400">/คน</span>
            </span>
            <span className="font-ui text-xs font-semibold text-primary-600 transition group-hover:translate-x-1">ลงทะเบียน →</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function ShopCard({ product, index }: { product: Product; index: number }) {
  const add = useCartStore((s) => s.add);
  const toast = useToast();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: index * 0.07 }}
      className="h-full"
    >
      <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gold-100 bg-white shadow-card transition duration-500 hover:-translate-y-1 hover:shadow-lift">
        <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-gold-500/0 via-gold-500/90 to-gold-500/0" />
        <Link to={`/shop/${product.id}`} className="relative m-3 mb-0 overflow-hidden rounded-xl bg-gradient-to-br from-primary-50 to-gold-50">
          <div className="aspect-square">
            {product.image ? (
              <img src={imageSrc(product.image)} alt={product.name} className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]" loading="lazy" />
            ) : (
              <div className="flex h-full items-center justify-center text-4xl text-gray-300">🛍</div>
            )}
          </div>
          {product.compare_price && product.compare_price > product.price ? (
            <span className="badge absolute left-2.5 top-2.5 bg-primary-600 text-gold-200">
              ลด {Math.round(((product.compare_price - product.price) / product.compare_price) * 100)}%
            </span>
          ) : null}
          {product.stock === 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-sm font-bold text-white">สินค้าหมด</span>}
        </Link>
        <div className="flex flex-1 flex-col p-4 pt-3">
          <Link to={`/shop/${product.id}`} className="line-clamp-1 font-semibold text-ink transition hover:text-primary-600">
            {product.name}
          </Link>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-bold text-primary-600">{formatTHB(product.price)}</span>
            {product.compare_price && product.compare_price > product.price && (
              <span className="text-xs text-gray-400 line-through">{formatTHB(product.compare_price)}</span>
            )}
          </div>
        </div>
        <div className="mt-auto border-t border-gold-100 bg-mist/70 p-3">
          <button
            className="btn-gold w-full"
            disabled={product.stock === 0}
            onClick={() => {
              add(product.id, 1);
              toast.success('เพิ่มสินค้าลงตะกร้าแล้ว');
            }}
          >
            + ใส่ตะกร้า
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function NewsCard({ item, index }: { item: NewsItem; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      className="h-full"
    >
      <Link to={`/news/${item.slug}`} className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gold-100 bg-white shadow-card transition duration-500 hover:-translate-y-1 hover:shadow-lift">
        <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-gold-500/0 via-gold-500/90 to-gold-500/0" />
        <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary-50 to-gold-50">
          {item.image ? (
            <img src={imageSrc(item.image)} alt={item.title} className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]" loading="lazy" />
          ) : null}
          <span className="badge absolute left-3 top-3 bg-white/90 text-primary-700 backdrop-blur-sm">{item.published_at ? formatDate(item.published_at) : 'ข่าว'}</span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="line-clamp-1 font-bold text-ink transition group-hover:text-primary-600">{item.title}</h3>
          <p className="mt-1 line-clamp-2 flex-1 text-sm text-gray-500">{item.summary}</p>
        </div>
        <div className="flex items-center justify-between border-t border-gold-100 bg-mist/70 px-5 py-3">
          <span className="font-ui text-xs font-semibold text-primary-600 transition group-hover:translate-x-1">อ่านต่อ →</span>
        </div>
      </Link>
    </motion.div>
  );
}

function ExhibitionStage({ halls }: { halls: MuseumEvent[] }) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const active = halls.find((h) => h.id === activeId) ?? halls.find((h) => h.id === 1) ?? halls[0];
  const [ratio, setRatio] = useState<number>(4 / 5);
  const ratios = useRef<Record<number, number>>({});
  const nextRound = active.rounds?.[0];

  useEffect(() => {
    const r = ratios.current[active.id];
    if (r) setRatio(r);
  }, [active.id]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.55 }}
      >
        <Link to={`/events/${active.slug}`} className="group block">
          <div className="relative rounded-[3px] bg-[#fdf9ee] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
            <div className="pointer-events-none absolute inset-1.5 rounded-[2px] ring-1 ring-gold-500/30" />
            <div className="pointer-events-none absolute inset-2.5 rounded-[2px] ring-1 ring-gold-500/50" />
            <div
              className="relative overflow-hidden rounded-[2px] bg-gradient-to-br from-primary-200 to-gold-100"
              style={{ aspectRatio: ratio, transition: 'aspect-ratio 0.7s cubic-bezier(0.4,0,0.2,1)' }}
            >
              {halls.map((h) => {
                const isActive = h.id === active.id;
                return h.image ? (
                  <img
                    key={h.id}
                    src={imageSrc(h.image)}
                    alt={h.title}
                    loading="lazy"
                    onLoad={(e) => {
                      const r = e.currentTarget.naturalWidth / Math.max(1, e.currentTarget.naturalHeight);
                      ratios.current[h.id] = r;
                      if (isActive) setRatio(r);
                    }}
                    className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0'}`}
                  />
                ) : null;
              })}
              <span className="badge absolute left-3 top-3 bg-primary-900/75 text-gold-200 backdrop-blur-sm">นิทรรศการถาวร</span>
            </div>
          </div>

          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-6 border-t border-gold-400/25 pt-5"
          >
            <p className="font-ui text-[11px] uppercase tracking-[0.3em] text-gold-300">เปิดชมถาวร</p>
            <h3 className="mt-2 font-display text-2xl leading-snug text-white transition group-hover:text-gold-200 sm:text-3xl">{active.title}</h3>
            {active.subtitle ? <p className="mt-2 text-sm leading-relaxed text-primary-100/75">{active.subtitle}</p> : null}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="font-ui text-xs text-white/45">
                {formatTHB(active.price)} บาท · ความจุ {active.capacity} ที่
                {nextRound?.date ? ` · รอบถัดไป ${formatDate(nextRound.date)}` : ''}
              </p>
              <span className="font-ui text-sm font-semibold text-gold-300 transition group-hover:translate-x-1">จองบัตรเข้าชม →</span>
            </div>
          </motion.div>
        </Link>
      </motion.div>

      <div className="flex flex-col" role="listbox" aria-label="เลือกห้องนิทรรศการ">
        {halls.map((h, i) => (
          <HallRow
            key={h.id}
            hall={h}
            index={i}
            active={h.id === active.id}
            onSelect={() => setActiveId(h.id)}
          />
        ))}
      </div>
    </>
  );
}

function HallRow({ hall, index, active, onSelect }: { hall: MuseumEvent; index: number; active: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={onSelect}
      onFocus={onSelect}
      role="option"
      aria-selected={active}
      aria-label={hall.title}
      className={`group flex w-full items-center gap-5 text-left sm:gap-6 ${index > 0 ? 'border-t border-white/10' : ''} ${active ? 'bg-white/[0.05]' : ''} px-3 py-5 transition-colors duration-300 hover:bg-white/[0.05] sm:px-4`}
    >
      <span className={`w-1 self-stretch rounded-full transition-all duration-300 ${active ? 'bg-gold-400' : 'bg-transparent'}`} />
      <span className="min-w-0 flex-1">
        <span className={`block line-clamp-1 font-bold leading-snug transition-colors duration-300 ${active ? 'text-white' : 'text-white/70 group-hover:text-white'}`}>
          {hall.title}
        </span>
        {hall.subtitle ? <span className="mt-1 block line-clamp-1 text-sm leading-relaxed text-white/50">{hall.subtitle}</span> : null}
      </span>
      <span
        aria-hidden
        className={`flex-none text-lg transition-all duration-300 ${active ? 'translate-x-0 text-gold-300' : '-translate-x-1 text-white/25 group-hover:text-white/50'}`}
      >
        →
      </span>
    </button>
  );
}

export function Seal({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="15" stroke="currentColor" strokeWidth="0.75" opacity="0.6" />
      <g fill="currentColor">
        <path d="M13 25 9.5 15l3.6 1.9L20 10l6.9 6.9 3.6-1.9-3.5 10Z" />
        <rect x="11.5" y="25" width="17" height="2.6" rx="0.6" />
      </g>
    </svg>
  );
}

function Section({ title, to, action, eyebrow, children }: { title: string; to?: string; action?: string; eyebrow?: string; children: React.ReactNode }) {
  return (
    <section className="container-museam py-16">
      {eyebrow && (
        <div className="mb-3 flex items-center gap-3">
          <Seal className="h-4 w-4 text-gold-500" />
          <span className="font-ui text-[11px] uppercase tracking-[0.3em] text-primary-700">{eyebrow}</span>
          <span className="rule-gold flex-1" />
        </div>
      )}
      <div className="mb-9 flex items-end justify-between gap-4">
        <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">{title}</h2>
        {to && action && (
          <Link to={to} className="flex-none font-ui text-sm font-semibold text-primary-600 hover:text-primary-700">
            {action} →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
