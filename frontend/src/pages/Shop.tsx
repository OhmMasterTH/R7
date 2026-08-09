import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { shopApi } from '@/api';
import { ProductCard } from '@/components/ProductCard';
import { PageLoader, SearchBox, Pagination, EmptyState, Select } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';

export default function Shop() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['shop', page, search, category],
    queryFn: () => shopApi.products({ page, limit: 12, search: search || undefined, category: category || undefined }),
  });
  const { data: cats } = useQuery({ queryKey: ['shop-cats'], queryFn: () => shopApi.categories() });

  return (
    <div>
      <PageHeader title="ร้านของที่ระลึก" subtitle="ของดีจากฝีมือช่างไทย ใช้เป็นของฝากและของที่ระลึกได้อย่างภาคภูมิ" />
      <div className="container-museam py-10">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="ค้นหาสินค้า…" />
          <div className="flex flex-wrap gap-2">
            <button className={`badge px-3 py-1.5 ${!category ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600'}`} onClick={() => { setCategory(''); setPage(1); }}>
              ทั้งหมด
            </button>
            {cats?.data?.map((c: { id: number; name: string }) => (
              <button key={c.id} className={`badge px-3 py-1.5 ${category === String(c.id) ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-600'}`} onClick={() => { setCategory(String(c.id)); setPage(1); }}>
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <PageLoader />
        ) : data?.data?.length ? (
          <>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
              {data.data.map((p: never) => (
                <ProductCard key={(p as { id: number }).id} product={p as never} />
              ))}
            </div>
            <Pagination page={page} total={data.meta.total} limit={12} onChange={setPage} />
          </>
        ) : (
          <EmptyState icon="🛍" title="ไม่พบสินค้า" message="ลองค้นหาด้วยคำอื่น" />
        )}
      </div>
    </div>
  );
}