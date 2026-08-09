import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import type { MuseumEvent } from '@/types';
import { formatTHB, imageSrc, formatDate } from '@/utils/format';

export function EventCard({ event, index = 0 }: { event: MuseumEvent; index?: number }) {
  const path = event.type === 'workshop' ? `/workshops/${event.slug}` : `/events/${event.slug}`;
  const isWorkshop = event.type === 'workshop';
  const nextRound = event.rounds?.[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: (index % 3) * 0.08 }}
    >
      <Link to={path} className="card group relative block overflow-hidden transition hover:shadow-lift">
        <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-gold-500/0 via-gold-500/90 to-gold-500/0" />
        <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary-50 to-gold-50">
          {event.image ? (
            <img src={imageSrc(event.image)} alt={event.title} className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]" loading="lazy" />
          ) : null}
          <span className="badge absolute left-3 top-3 bg-white/90 text-primary-700 backdrop-blur">
            {isWorkshop ? 'เวิร์กชอป' : 'นิทรรศการ'}
          </span>
        </div>
        <div className="flex flex-col p-5">
          <h3 className="line-clamp-1 font-bold text-ink group-hover:text-primary-600">{event.title}</h3>
          {event.subtitle && <p className="mt-1 line-clamp-2 text-sm text-gray-500">{event.subtitle}</p>}
          <div className="mt-4 flex items-center justify-between border-t border-gold-100 bg-mist/70 px-5 py-3 -mx-5 -mb-5">
            <div>
              <p className="text-sm font-bold text-primary-600">{formatTHB(event.price)}</p>
              <p className="text-xs text-gray-400">
                {nextRound?.date ? formatDate(nextRound.date) : formatDate(event.start_date)}
                {isWorkshop && event.instructor ? ` · ${event.instructor}` : ''}
              </p>
            </div>
            <span className="text-sm font-semibold text-primary-600 transition group-hover:translate-x-1">จอง →</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}