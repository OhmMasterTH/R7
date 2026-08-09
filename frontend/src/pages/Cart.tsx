import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useCartStore } from '@/stores/cart';
import { shopApi } from '@/api';
import { Card, Button, PageLoader, Spinner } from '@/components/ui';
import { EmptyState } from '@/components/ui';
import { formatTHB, imageSrc } from '@/utils/format';
import { useAuthStore } from '@/stores/auth';

export default function Cart() {
  const lines = useCartStore((s) => s.lines);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);
  const token = useAuthStore((s) => s.token);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['cart', lines],
    queryFn: () => shopApi.cartSummary(lines),
    enabled: lines.length > 0,
  });

  if (lines.length === 0) return <EmptyState icon="🛒" title="ตะกร้าว่างเปล่า" message="ยังไม่มีสินค้าในตะกร้า" action={<Link to="/shop" className="btn-primary">ไปช้อปปิ้ง</Link>} />;

  if (isLoading) return <PageLoader />;
  const summary = data?.data;

  return (
    <div className="container-museam py-10">
      <h1 className="mb-6 text-3xl font-extrabold text-ink">ตะกร้าสินค้า</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {summary?.details?.map((item: { id: number; name: string; price: number; quantity: number; line_total: number; image: string | null; stock: number }) => (
            <Card key={item.id} className="flex items-center gap-4 p-4">
              <div className="h-20 w-20 flex-none overflow-hidden rounded-default bg-gray-100">
                {item.image ? <img src={imageSrc(item.image)} alt={item.name} className="h-full w-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <Link to={`/shop/${item.id}`} className="font-semibold text-ink hover:text-primary-600">{item.name}</Link>
                <p className="text-sm text-primary-600">{formatTHB(item.line_total)}</p>
              </div>
              <div className="flex items-center rounded-default border border-gray-200">
                <button className="px-2 py-1.5 text-gray-500" onClick={() => setQuantity(item.id, item.quantity - 1)}>−</button>
                <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                <button className="px-2 py-1.5 text-gray-500" onClick={() => setQuantity(item.id, Math.min(item.stock, item.quantity + 1))}>+</button>
              </div>
              <button className="text-gray-400 hover:text-red-500" onClick={() => remove(item.id)} aria-label="ลบ">🗑</button>
            </Card>
          ))}
        </div>
        <div>
          <Card className="p-5">
            <h2 className="text-lg font-bold text-ink">สรุปยอด</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">ยอดรวมสินค้า</dt><dd>{formatTHB(summary?.subtotal ?? 0)}</dd></div>
              {summary?.member_discount ? (
                <div className="flex justify-between text-primary-600"><dt>ส่วนลดสมาชิก</dt><dd>-{formatTHB(summary.member_discount)}</dd></div>
              ) : null}
            </dl>
            <div className="mt-4 flex justify-between border-t border-gray-100 pt-4 text-base font-bold">
              <span>รวมทั้งสิ้น</span>
              <span>{formatTHB((summary?.subtotal ?? 0) - (summary?.member_discount ?? 0))}</span>
            </div>
            {token ? (
              <Link to="/checkout" className="btn-primary mt-4 w-full">ดำเนินการชำระเงิน</Link>
            ) : (
              <Link to="/login" className="btn-primary mt-4 w-full">เข้าสู่ระบบเพื่อชำระเงิน</Link>
            )}
            <button onClick={() => refetch()} className="btn-ghost mt-2 w-full"><Spinner className="mr-1 h-4 w-4" /> คำนวณใหม่</button>
          </Card>
        </div>
      </div>
    </div>
  );
}