import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { newsApi } from '@/api';
import { PageLoader, EmptyState } from '@/components/ui';
import { formatDate, imageSrc } from '@/utils/format';

export default function NewsDetail() {
  const { slug } = useParams();
  const { data, isLoading } = useQuery({ queryKey: ['news', slug], queryFn: () => newsApi.detail(slug!) });
  const item = data?.data;

  if (isLoading) return <PageLoader />;
  if (!item) return <EmptyState icon="📰" title="ไม่พบข่าว" />;

  return (
    <div className="container-museam max-w-3xl py-10">
      <Link to="/news" className="text-sm text-gray-400 hover:text-primary-600">← กลับข่าวสาร</Link>
      {item.image && (
        <div className="mt-4 aspect-[16/9] overflow-hidden rounded-2xl bg-primary-50">
          <img src={imageSrc(item.image)} alt={item.title} className="h-full w-full object-cover" />
        </div>
      )}
      <h1 className="mt-6 text-3xl font-extrabold text-ink">{item.title}</h1>
      <p className="mt-2 text-sm text-gray-400">{formatDate(item.published_at)}</p>
      <div className="prose mt-6 leading-relaxed text-gray-600">
        {item.summary && <p className="mb-4 font-medium text-ink">{item.summary}</p>}
        <p>{item.content ?? 'เนื้อหาเตรียมเผยแพร่เร็วๆ นี้'}</p>
      </div>
    </div>
  );
}