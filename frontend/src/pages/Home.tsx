import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { eventsApi, shopApi, newsApi, settingsApi } from '@/api';
import { SkeletonCard } from '@/components/ui';
import { useCartStore } from '@/stores/cart';
import { useToast } from '@/components/toast';
import { imageSrc, formatTHB, formatDate } from '@/utils/format';
import { track } from '@/utils/track';
import type { MuseumEvent, Product } from '@/types';

type NewsItem = { id: number; title: string; summary: string | null; image: string | null; published_at: string | null; slug: string | null };

export default function Home() {
  const { t } = useTranslation();
  const { data: exhibitions } = useQuery({ queryKey: ['events', 'exhibition', 'permanent'], queryFn: () => eventsApi.list({ type: 'exhibition', exhibition_kind: 'permanent', limit: 4 }) });
  const { data: specials } = useQuery({ queryKey: ['events', 'exhibition', 'special'], queryFn: () => eventsApi.list({ type: 'exhibition', exhibition_kind: 'special', limit: 4 }) });
  const { data: workshops } = useQuery({ queryKey: ['events', 'workshop'], queryFn: () => eventsApi.list({ type: 'workshop', limit: 3 }) });
  const { data: products } = useQuery({ queryKey: ['shop', 'featured'], queryFn: () => shopApi.products({ limit: 4 }) });
  const { data: news } = useQuery({ queryKey: ['news'], queryFn: () => newsApi.list() });
  const { data: profile } = useQuery({ queryKey: ['profile'], queryFn: () => settingsApi.profile() });

  const p = profile?.data;
  const exList = exhibitions?.data ?? [];
  const hallList = [...exList].sort((a, b) => a.id - b.id);

  return (
    <div>
      <Hero tagline={p?.tagline} description={p?.description} />

      {/* Permanent exhibitions — floor hall guide */}
      <section className="relative overflow-hidden bg-[#241014] py-20 lg:py-28">
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundImage: 'radial-gradient(900px 420px at 88% 0%, rgba(201,162,39,0.10), transparent 62%)' }}
        />
        <div className="container-museam relative">
          <SectionHead
            dark
            index="PERMANENT"
            label={t('home.permanentLabel')}
            title={t('home.permanentTitle')}
            to="/exhibitions"
            action={t('home.viewAll')}
          />
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/70">{t('home.permanentDesc')}</p>

          {hallList.length > 0 ? (
            <div className="mt-12 grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
              <ExhibitionStage halls={hallList} />
            </div>
          ) : (
            <div className="mt-12 grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
              <div className="animate-pulse">
                <div className="rounded-lg bg-white/5 p-2">
                  <div className="aspect-[5/6] rounded-md bg-white/10" />
                </div>
                <div className="mt-6 h-4 w-2/3 rounded-sm bg-white/10" />
                <div className="mt-3 h-8 w-1/2 rounded-sm bg-white/10" />
              </div>
              <div className="flex flex-col justify-between gap-8">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="flex items-center gap-5 border-b border-white/10 pb-6">
                      <div className="h-3 w-8 rounded-sm bg-white/10" />
                      <div className="flex-1 space-y-2">
                        <div className="h-5 w-3/4 rounded-sm bg-white/10" />
                        <div className="h-3 w-1/2 rounded-sm bg-white/10" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Special exhibitions */}
      <section className="border-t border-ink/5 bg-paper/60">
        <div className="container-museam py-20 lg:py-24">
          <SectionHead index="SPECIAL" label={t('home.specialLabel')} title={t('home.specialTitle')} to="/exhibitions?tab=special" action={t('home.specialAll')} />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {specials ? (
              specials.data.length ? (
                specials.data.map((e: MuseumEvent, i: number) => <SpecialCard key={e.id} event={e} index={i} />)
              ) : (
                <p className="text-sm text-gray-500">{t('home.specialEmpty')}</p>
              )
            ) : (
              [0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)
            )}
          </div>
        </div>
      </section>

      {/* Workshops */}
      <section className="bg-paper/60">
        <div className="container-museam py-20 lg:py-24">
          <SectionHead index="EVENTS" label={t('home.workshopLabel')} title={t('home.workshopTitle')} to="/workshops" action={t('home.workshopAll')} />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {workshops ? workshops.data.map((e: MuseumEvent, i: number) => <WorkshopCard key={e.id} event={e} index={i} />) : [0, 1, 2].map((i) => <SkeletonCard key={i} />)}
          </div>
        </div>
      </section>

      {/* Shop */}
      <section className="border-t border-ink/5 bg-paper">
        <div className="container-museam py-20 lg:py-24">
          <SectionHead index="SHOP" label={t('home.shopLabel')} title={t('home.shopTitle')} to="/shop" action={t('home.shopAll')} />
          <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {products ? products.data.map((pdt: Product, i: number) => <ShopCard key={pdt.id} product={pdt} index={i} />) : [0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        </div>
      </section>

      {/* Membership CTA */}
      <section className="relative overflow-hidden bg-[#241014] py-20 lg:py-28">
        <Seal className="pointer-events-none absolute -right-14 -top-14 h-80 w-80 text-gold-500/[0.06]" />
        <div className="container-museam relative">
          <div className="grid items-center gap-10 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <SectionHead dark index="MEMBERSHIP" label={t('home.membershipLabel')} title={t('home.membershipTitle')} />
              <p className="mt-5 max-w-lg text-white/70">{t('home.membershipDesc')}</p>
              <ul className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {(t('home.membershipBenefits', { returnObjects: true }) as unknown as string[]).map((b) => (
                  <li key={b} className="flex items-center gap-3">
                    <span className="h-1.5 w-1.5 flex-none rounded-full bg-gold-400" />
                    <span className="text-sm text-gold-100/90">{b}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <Link to="/register" className="btn-gold px-7 py-3.5 text-base">{t('home.membershipCta')}</Link>
              <p className="font-ui text-xs text-gold-200/50">{t('home.membershipNote')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* News */}
      <section className="border-t border-ink/5 bg-paper/60">
        <div className="container-museam py-20 lg:py-24">
          <SectionHead index="NEWS" label={t('home.newsLabel')} title={t('home.newsTitle')} to="/news" action={t('home.newsAll')} />
          <div className="mt-12 divide-y divide-ink/10 border-y border-ink/10">
            {news ? news.data.slice(0, 4).map((n: NewsItem, i: number) => <NewsRow key={n.id} item={n} index={i} />) : [0, 1, 2, 3].map((i) => <NewsRowSkeleton key={i} />)}
          </div>
        </div>
      </section>
    </div>
  );
}

function Hero({ tagline, description }: { tagline?: string; description?: string }) {
  const { t } = useTranslation();
  return (
    <section className="relative flex min-h-[640px] items-end overflow-hidden lg:min-h-[720px]">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/images/hero-bg.webp)' }}
        role="img"
        aria-label={t('home.heroAria')}
      />

      <div className="absolute inset-0 bg-gradient-to-t from-[#1c0d11] via-[#1c0d11]/55 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-transparent" />

      <div className="container-museam relative pb-14 pt-32 lg:pb-20">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }}>
          <div className="mb-7 flex items-center gap-3">
            <span className="h-px w-10 bg-gold-400" />
            <p className="font-ui text-[11px] uppercase tracking-[0.3em] text-gold-300">{tagline ?? t('home.heroTagline')}</p>
          </div>

          <h1 className="max-w-4xl font-serif text-4xl font-extrabold leading-[1.12] text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.45)] sm:text-6xl lg:text-7xl">
            {t('home.heroTitle1')}
            <span className="block text-gold-200">{t('home.heroTitle2')}</span>
          </h1>
          <p className="mt-4 max-w-2xl font-serif text-lg font-semibold text-white/85 sm:text-xl">{t('home.heroSub')}</p>
          <p className="mt-3 max-w-xl leading-relaxed text-white/70">{description ?? t('home.heroDesc')}</p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/exhibitions" className="btn-gold px-7 py-3.5 text-base">{t('home.heroCtaBooking')}</Link>
            <Link to="/workshops" className="btn border border-white/40 px-7 py-3.5 text-base text-white hover:bg-white/10">{t('home.heroCtaWorkshop')}</Link>
          </div>

          <div className="mt-12 grid max-w-2xl grid-cols-1 gap-y-3 border-t border-white/15 pt-6 font-ui text-[11px] uppercase tracking-[0.22em] text-white/60 sm:grid-cols-3 sm:gap-x-6">
            <span>{t('home.heroOpenDays')}</span>
            <span>{t('home.heroOpenHours')}</span>
            <span className="text-gold-300/90">{t('home.heroPermanent')}</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function SectionHead({
  index,
  label,
  title,
  to,
  action,
  dark = false,
}: {
  index?: string;
  label: string;
  title: string;
  to?: string;
  action?: string;
  dark?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center gap-4">
        <span className="font-ui text-[11px] uppercase tracking-[0.3em] text-gold-600">{index}</span>
        <span className={`h-px w-14 ${dark ? 'bg-gold-400/50' : 'bg-gold-500/50'}`} />
        <span className={`font-ui text-[11px] uppercase tracking-[0.3em] ${dark ? 'text-gold-300' : 'text-primary-700'}`}>{label}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <h2 className={`font-serif text-3xl font-bold leading-tight sm:text-4xl ${dark ? 'text-white' : 'text-ink'}`}>{title}</h2>
        {to && action && (
          <Link to={to} className={`group flex-none font-ui text-sm font-semibold ${dark ? 'text-gold-300 hover:text-gold-200' : 'text-primary-600 hover:text-primary-700'}`}>
            {action}
            <span className="ml-1 inline-block transition-transform group-hover:translate-x-1">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}

function SpecialCard({ event, index }: { event: MuseumEvent; index: number }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-US' : 'th-TH';
  const path = `/events/${event.slug}`;
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : '');
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: index * 0.07 }}
      className="h-full"
    >
      <Link to={path} className="group flex h-full flex-col overflow-hidden rounded-xl border border-ink/10 bg-white transition duration-500 hover:-translate-y-1 hover:shadow-lift">
        <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary-50 to-gold-50">
          {event.image ? <img src={imageSrc(event.image)} alt={event.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" loading="lazy" /> : null}
          <span className="absolute left-3 top-3 rounded-full bg-primary-900/85 px-3 py-1 font-ui text-[11px] font-medium tracking-wide text-gold-200 backdrop-blur-sm">{t('home.specialBadge')}</span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <p className="font-ui text-[11px] font-semibold text-primary-600">
            {event.start_date && event.end_date ? `${fmt(event.start_date)} – ${fmt(event.end_date)}` : ''}
          </p>
          <h3 className="mt-1.5 line-clamp-2 font-serif text-lg font-bold text-ink">{event.title}</h3>
          {event.subtitle ? <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-500">{event.subtitle}</p> : <div className="flex-1" />}
          <div className="mt-4 flex items-center justify-between border-t border-ink/5 pt-4">
            <span className="text-sm font-bold text-primary-600">
              {formatTHB(event.price)} <span className="font-normal text-gray-400">{t('common.perPerson')}</span>
            </span>
            <span className="font-ui text-xs font-semibold text-primary-600 transition-transform group-hover:translate-x-1">{t('common.registerNow')}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function WorkshopCard({ event, index }: { event: MuseumEvent; index: number }) {
  const { t } = useTranslation();
  const nextRound = event.rounds?.[0];
  const path = `/workshops/${event.slug}`;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: index * 0.08 }}
      className="h-full"
    >
      <Link to={path} className="group flex h-full flex-col overflow-hidden rounded-xl border border-ink/10 bg-white transition duration-500 hover:-translate-y-1 hover:shadow-lift">
        <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary-50 to-gold-50">
          {event.image ? (
            <img src={imageSrc(event.image)} alt={event.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
          ) : null}
          {nextRound?.date && (
            <span className="absolute bottom-3 left-3 rounded-full bg-[#1c0d11]/85 px-3 py-1 font-ui text-[11px] font-medium tracking-wide text-gold-200 backdrop-blur-sm">
              {formatDate(nextRound.date)}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <span className="font-ui text-[10px] uppercase tracking-[0.25em] text-primary-500">{event.category ?? t('common.news')}</span>
          <h3 className="mt-1.5 line-clamp-1 font-serif text-lg font-bold text-ink">{event.title}</h3>
          {event.instructor && <p className="mt-0.5 font-ui text-xs text-gray-400">{t('home.workshopInstructor', { name: event.instructor })}</p>}
          <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-gray-500">{event.subtitle}</p>
          <div className="mt-4 flex items-center justify-between border-t border-ink/5 pt-4">
            <span className="text-sm font-bold text-primary-600">
              {formatTHB(event.price)} <span className="font-normal text-gray-400">{t('common.perPerson')}</span>
            </span>
            <span className="font-ui text-xs font-semibold text-primary-600 transition-transform group-hover:translate-x-1">{t('common.registerNow')}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function ShopCard({ product, index }: { product: Product; index: number }) {
  const add = useCartStore((s) => s.add);
  const toast = useToast();
  const { t } = useTranslation();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay: index * 0.07 }}
      className="h-full"
    >
      <div className="group flex h-full flex-col overflow-hidden rounded-xl border border-ink/10 bg-white transition duration-500 hover:-translate-y-1 hover:shadow-lift">
        <Link to={`/shop/${product.id}`} className="relative overflow-hidden bg-gradient-to-br from-primary-50 to-gold-50">
          <div className="aspect-square">
            {product.image ? (
              <img src={imageSrc(product.image)} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
            ) : (
              <div className="flex h-full items-center justify-center text-4xl text-gray-300">🛍</div>
            )}
          </div>
          {product.compare_price && product.compare_price > product.price ? (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-primary-600 px-2.5 py-0.5 font-ui text-[11px] font-semibold text-gold-200">
              {t('common.discountPercent', { percent: Math.round(((product.compare_price - product.price) / product.compare_price) * 100) })}
            </span>
          ) : null}
          {product.stock === 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-sm font-bold text-white">{t('common.soldOut')}</span>}
        </Link>
        <div className="flex flex-1 flex-col p-4">
          <Link to={`/shop/${product.id}`} className="line-clamp-1 text-sm font-semibold text-ink transition hover:text-primary-600">
            {product.name}
          </Link>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-bold text-primary-600">{formatTHB(product.price)}</span>
            {product.compare_price && product.compare_price > product.price && (
              <span className="text-xs text-gray-400 line-through">{formatTHB(product.compare_price)}</span>
            )}
          </div>
        </div>
        <div className="p-3 pt-0">
          <button
            className="w-full rounded-lg border border-ink/10 px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-[#241014] hover:text-gold-200 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={product.stock === 0}
            onClick={() => {
              add(product.id, 1);
              toast.success(t('common.addedToCart'));
              track('add_to_cart', { product_id: product.id, product_name: product.name, price: product.price }, { category: 'shop' });
            }}
          >
            {t('common.addToCart')}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function NewsRow({ item, index }: { item: NewsItem; index: number }) {
  const { t, i18n } = useTranslation();
  const date = item.published_at ? new Date(item.published_at) : null;
  const locale = i18n.language === 'en' ? 'en-US' : 'th-TH';
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: index * 0.05 }}
    >
      <Link to={`/news/${item.slug}`} className="group flex items-center gap-6 py-6 sm:gap-10">
        <span className="w-16 flex-none font-ui text-2xl font-semibold tabular-nums text-primary-500/70">
          {date ? String(date.getDate()).padStart(2, '0') : '—'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-ui text-[10px] uppercase tracking-[0.25em] text-gray-400">
            {date ? date.toLocaleDateString(locale, { month: 'short', year: 'numeric' }) : t('common.news')}
          </p>
          <h3 className="mt-1 line-clamp-1 font-serif text-lg font-bold text-ink transition group-hover:text-primary-600 sm:text-xl">{item.title}</h3>
          <p className="mt-1 line-clamp-1 text-sm text-gray-500">{item.summary}</p>
        </div>
        <span className="hidden flex-none text-xl text-gray-300 transition-transform group-hover:translate-x-1 group-hover:text-primary-500 sm:block">→</span>
      </Link>
    </motion.div>
  );
}

function NewsRowSkeleton() {
  return (
    <div className="flex animate-pulse items-center gap-6 py-6 sm:gap-10">
      <span className="h-7 w-10 rounded-sm bg-ink/10" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-24 rounded-sm bg-ink/10" />
        <div className="h-5 w-2/3 rounded-sm bg-ink/10" />
        <div className="h-3 w-full rounded-sm bg-ink/10" />
      </div>
    </div>
  );
}

function ExhibitionStage({ halls }: { halls: MuseumEvent[] }) {
  const { t } = useTranslation();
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
          <div className="rounded-lg border border-white/15 bg-white/5 p-2.5">
            <div className="relative overflow-hidden rounded-md bg-gradient-to-br from-primary-200 to-gold-100" style={{ aspectRatio: ratio, transition: 'aspect-ratio 0.7s cubic-bezier(0.4,0,0.2,1)' }}>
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
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0'}`}
                  />
                ) : null;
              })}
              <span className="absolute left-3 top-3 rounded-full bg-[#1c0d11]/85 px-3 py-1 font-ui text-[11px] font-medium tracking-wide text-gold-200 backdrop-blur-sm">
                {t('home.hallPermanent')}
              </span>
            </div>
          </div>

          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-6 border-t border-white/10 pt-5"
          >
            <p className="font-ui text-[11px] uppercase tracking-[0.3em] text-gold-300">{t('home.hallOpen', { id: active.id })}</p>
            <h3 className="mt-2 font-serif text-2xl font-bold leading-snug text-white transition group-hover:text-gold-200 sm:text-3xl">{active.title}</h3>
            {active.subtitle ? <p className="mt-2 text-sm leading-relaxed text-white/65">{active.subtitle}</p> : null}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="font-ui text-xs text-white/45">
                {t('home.hallPrice', { price: formatTHB(active.price), capacity: active.capacity })}
                {nextRound?.date ? t('home.hallNextRound', { date: formatDate(nextRound.date) }) : ''}
              </p>
              <span className="font-ui text-sm font-semibold text-gold-300 transition-transform group-hover:translate-x-1">{t('home.hallBook')}</span>
            </div>
          </motion.div>
        </Link>
      </motion.div>

      <div className="flex flex-col" role="listbox" aria-label={t('home.hallAria')}>
        {halls.map((h, i) => (
          <HallRow key={h.id} hall={h} index={i} active={h.id === active.id} onSelect={() => setActiveId(h.id)} />
        ))}
      </div>
    </>
  );
}

function HallRow({ hall, index, active, onSelect }: { hall: MuseumEvent; index: number; active: boolean; onSelect: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={onSelect}
      onFocus={onSelect}
      role="option"
      aria-selected={active}
      aria-label={hall.title}
      className={`group flex w-full items-center gap-5 text-left sm:gap-6 ${index > 0 ? 'border-t border-white/10' : ''} py-5 transition-colors duration-300`}
    >
      <span className={`w-10 flex-none font-ui text-sm tabular-nums transition-colors duration-300 ${active ? 'text-gold-400' : 'text-white/30'}`}>
        {String(index + 1).padStart(2, '0')}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block line-clamp-1 font-serif text-lg font-bold leading-snug transition-colors duration-300 ${active ? 'text-white' : 'text-white/65 group-hover:text-white'}`}>
          {hall.title}
        </span>
        {hall.subtitle ? <span className="mt-1 block line-clamp-1 text-sm leading-relaxed text-white/45">{hall.subtitle}</span> : null}
      </span>
      <span
        aria-hidden
        className={`h-1.5 w-1.5 flex-none rounded-full transition-all duration-300 ${active ? 'bg-gold-400' : 'bg-transparent ring-1 ring-white/30'}`}
      />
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
