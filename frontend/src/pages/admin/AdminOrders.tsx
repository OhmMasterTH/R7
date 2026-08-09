import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, Badge, Button, Select, PageLoader, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatTHB, formatDateTime } from '@/utils/format';
import type { Order } from '@/types';

export default function AdminOrders() {
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const { data, isLoading } = useQuery<{ data: Order[] }>({
    queryKey: ['admin-orders', status],
    queryFn: () => adminApi.orders({ status: status || undefined }),
  });
  const orders = data?.data ?? [];

  const updateStatus = async (id: number, newStatus: string) => {
    try {
      await adminApi.updateOrder(id, { status: newStatus, payment_status: newStatus === 'delivered' || newStatus === 'shipped' ? 'paid' : 'paid' });
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      toast.success('อัปเดตสถานะแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'อัปเดตล้มเหลว');
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">คำสั่งซื้อสินค้า</h1>
      <div className="flex gap-2">
        {[{ v: '', l: 'ทั้งหมด' }, { v: 'pending', l: 'รอชำระ' }, { v: 'paid', l: 'ชำระแล้ว' }, { v: 'shipped', l: 'จัดส่ง' }, { v: 'delivered', l: 'ส่งแล้ว' }, { v: 'cancelled', l: 'ยกเลิก' }].map((s) => (
          <button key={s.v} onClick={() => setStatus(s.v)} className={`btn ${status === s.v ? 'btn-primary' : 'btn-outline'}`}>{s.l}</button>
        ))}
      </div>
      {isLoading ? (
        <PageLoader />
      ) : orders.length === 0 ? (
        <EmptyState icon="🛍" title="ไม่มีคำสั่งซื้อ" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
                <th className="px-4 py-3">เลขที่</th><th className="px-4 py-3">ผู้รับ</th><th className="px-4 py-3">ยอดรวม</th><th className="px-4 py-3">การชำระ</th><th className="px-4 py-3">สถานะ</th><th className="px-4 py-3">เมื่อ</th><th className="px-4 py-3">อัปเดต</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-gray-50 hover:bg-mist/40">
                  <td className="px-4 py-3 font-semibold text-primary-700">{o.order_no}</td>
                  <td className="px-4 py-3"><p className="text-ink">{o.recipient}</p><p className="text-xs text-gray-400">{o.phone}</p></td>
                  <td className="px-4 py-3 font-semibold text-ink">{formatTHB(o.total)}</td>
                  <td className="px-4 py-3"><Badge status={o.payment_status} /></td>
                  <td className="px-4 py-3"><Badge status={o.status} /></td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(o.created_at)}</td>
                  <td className="px-4 py-3">
                    <Select value={o.status} onChange={(e) => updateStatus(o.id, e.target.value)} className="w-32">
                      <option value="pending">รอชำระ</option><option value="paid">ชำระแล้ว</option><option value="shipped">จัดส่งแล้ว</option><option value="delivered">ส่งถึงแล้ว</option><option value="cancelled">ยกเลิก</option>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}