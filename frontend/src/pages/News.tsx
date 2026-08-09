import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { newsApi } from '@/api';
import { PageHeader } from '@/components/PageHeader';
import { PageLoader, EmptyState } from '@/components/ui';
import { formatDate, imageSrc } from '@/utils/format';
import type { NewsItem } from '@/types';

export default function News() {
  const { data, isLoading } = useQuery({ queryKey: ['news'], queryFn: () => newsApi.list() });
  const items: NewsItem[] = data?.data ?? [];

  return (
    <div>
      <PageHeader title="ข่าวสารและประกาศ" subtitle="ติดตามข่าวสาร กิจกรรม และประกาศล่าสุดจากพิพิธภัณฑ์" />
      <div className="container-museam py-10">
        {isLoading ? (
          <PageLoader />
        ) : items.length === 0 ? (
          <EmptyState icon="📰" title="ยังไม่มีข่าว" />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((n) => (
              <Link key={n.id} to={`/news/${n.slug}`} className="card group overflow-hidden transition hover:shadow-lift">
                <div className="aspect-[16/9] w-full bg-gradient-to-br from-primary-100 to-primary-200">
                  {n.image ? <img src={imageSrc(n.image)} alt={n.title} className="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" /> : null}
                </div>
                <div className="p-5">
                  <p className="text-xs text-gray-400">{formatDate(n.published_at)}</p>
                  <h2 className="mt-1 font-bold text-ink group-hover:text-primary-600">{n.title}</h2>
                  {n.summary && <p className="mt-1 line-clamp-2 text-sm text-gray-500">{n.summary}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}