import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { shopApi } from '@/api';
import { useCartStore } from '@/stores/cart';
import { PageLoader, Button, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatTHB, imageSrc, formatDate } from '@/utils/format';
import { track } from '@/utils/track';
import type { Product } from '@/types';

function TrackView({ product }: { product: Product }) {
  useEffect(() => {
    track('view_product', { product_id: product.id, product_name: product.name, price: product.price }, { category: 'shop' });
  }, [product.id]);
  return null;
}

export default function ProductDetail() {
  const { id } = useParams();
  const [qty, setQty] = useState(1);
  const add = useCartStore((s) => s.add);
  const toast = useToast();
  const productId = Number(id);

  const { data, isLoading } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => shopApi.product(productId),
    enabled: Number.isInteger(productId),
  });

  if (isLoading) return <PageLoader />;
  const p: Product | undefined = data?.data;
  if (!p) return <EmptyState icon="🛍" title="ไม่พบสินค้า" />;

  return (
    <div className="container-museam py-10">
      <TrackView product={p} />
      <Link to="/shop" className="text-sm text-gray-400 hover:text-primary-600">
        ← กลับร้านค้า
      </Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200">
          {p.image ? <img src={imageSrc(p.image)} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-6xl text-gray-300">🛍</div>}
        </div>
        <div>
          {p.category_name && <span className="badge bg-gray-100 text-gray-600">{p.category_name}</span>}
          <h1 className="mt-2 text-3xl font-extrabold text-ink">{p.name}</h1>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-2xl font-bold text-primary-600">{formatTHB(p.price)}</span>
            {p.compare_price && p.compare_price > p.price && <span className="text-gray-400 line-through">{formatTHB(p.compare_price)}</span>}
          </div>
          <p className="mt-5 leading-relaxed text-gray-600">{p.description || 'ไม่มีคำอธิบายสินค้า'}</p>

          <div className="mt-6 flex items-center gap-3">
            <span className="text-sm font-medium text-gray-600">จำนวน</span>
            <div className="flex items-center rounded-default border border-gray-200">
              <button className="px-3 py-2 text-gray-500 hover:text-primary-600" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span className="w-10 text-center font-semibold">{qty}</span>
              <button className="px-3 py-2 text-gray-500 hover:text-primary-600" onClick={() => setQty((q) => Math.min(Math.max(1, p.stock), q + 1))}>+</button>
            </div>
            <span className="text-sm text-gray-400">มี {p.stock} ชิ้น</span>
          </div>

          <div className="mt-6 flex gap-3">
            <Button
              disabled={p.stock === 0}
              onClick={() => {
                add(p.id, qty);
                toast.success('เพิ่มสินค้าลงตะกร้าแล้ว');
                track('add_to_cart', { product_id: p.id, product_name: p.name, price: p.price, quantity: qty }, { category: 'shop' });
              }}
            >
              เพิ่มลงตะกร้า
            </Button>
            <Link to="/cart" className="btn-outline">
              ดูตะกร้า
            </Link>
          </div>
          <p className="mt-6 text-xs text-gray-400">ข้อมูลอัปเดตล่าสุด: {formatDate(new Date().toISOString())}</p>
        </div>
      </div>
    </div>
  );
}