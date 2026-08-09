import { useQuery } from '@tanstack/react-query';
import { shopApi } from '@/api';
import { Card, Badge, EmptyState } from '@/components/ui';
import { formatTHB, formatDateTime, statusLabel } from '@/utils/format';
import type { Order } from '@/types';

export default function MyOrders() {
  const { data, isLoading } = useQuery({ queryKey: ['my-orders'], queryFn: () => shopApi.myOrders() });
  const orders: Order[] = data?.data ?? [];

  return (
    <div className="container-museam py-10">
      <h1 className="mb-6 text-3xl font-extrabold text-ink">ประวัติคำสั่งซื้อ</h1>
      {isLoading ? null : orders.length === 0 ? (
        <EmptyState icon="📦" title="ยังไม่มีคำสั่งซื้อ" message="เมื่อคุณสั่งซื้อสินค้า ประวัติจะปรากฏที่นี่" />
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <Card key={o.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{o.order_no}</p>
                  <p className="text-xs text-gray-400">{formatDateTime(o.created_at)}</p>
                </div>
                <Badge status={o.status} />
              </div>
              <p className="mt-3 text-sm text-gray-500">
                จำนวน {o.items?.length ?? 0} รายการ ยอด {formatTHB(o.total)}
                {o.tracking_no ? ` · เลขพัสดุ: ${o.tracking_no}` : ''}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}