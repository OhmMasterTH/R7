import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { adminApi } from '@/api';
import { Card, Badge, Button, Input, PageLoader, EmptyState } from '@/components/ui';
import { AdminBookingCalendar } from '@/components/AdminBookingCalendar';
import { useToast } from '@/components/toast';
import { formatTHB, formatDateTime } from '@/utils/format';
import type { Booking } from '@/types';

export default function AdminBookings() {
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [view, setView] = useState<'table' | 'calendar'>('table');

  const { data, isLoading } = useQuery<{ data: Booking[] }>({
    queryKey: ['admin-bookings', status, q],
    queryFn: () => adminApi.bookings({ status: status || undefined, search: q || undefined }),
  });
  const bookings = data?.data ?? [];

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin-bookings'] });
    qc.invalidateQueries({ queryKey: ['admin-bookings-calendar'] });
  };

  const run = async (fn: () => Promise<unknown>, okMsg: string) => {
    try {
      await fn();
      invalidate();
      toast.success(okMsg);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'ผิดพลาด');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-ink">การจัดการการจอง</h1>
        <div className="flex gap-2">
          <Input placeholder="ค้นหา..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <Button onClick={() => setQ(search)}>ค้นหา</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-default border border-gray-200 bg-white p-1">
          <button onClick={() => setView('table')} className={`px-3 py-1.5 rounded-default text-sm font-medium transition ${view === 'table' ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-primary-50'}`}>ตาราง</button>
          <button onClick={() => setView('calendar')} className={`px-3 py-1.5 rounded-default text-sm font-medium transition ${view === 'calendar' ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-primary-50'}`}>ปฏิทิน</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ v: '', l: 'ทั้งหมด' }, { v: 'pending', l: 'รออนุมัติ' }, { v: 'pending_payment', l: 'รอชำระเงิน' }, { v: 'confirmed', l: 'ยืนยันแล้ว' }, { v: 'completed', l: 'เสร็จสิ้น' }, { v: 'cancelled', l: 'ยกเลิก' }].map((s) => (
            <button key={s.v} onClick={() => setStatus(s.v)} className={`btn ${status === s.v ? 'btn-primary' : 'btn-outline'}`}>{s.l}</button>
          ))}
        </div>
      </div>

      {view === 'calendar' ? (
        <AdminBookingCalendar status={status} />
      ) : isLoading ? (
        <PageLoader />
      ) : bookings.length === 0 ? (
        <EmptyState icon="🗓" title="ไม่พบรายการ" message="ลองเปลี่ยนเงื่อนไขการค้นหา" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
                <th className="px-4 py-3">เลขที่จอง</th>
                <th className="px-4 py-3">รายการ</th>
                <th className="px-4 py-3">ผู้ติดต่อ</th>
                <th className="px-4 py-3">ยอด</th>
                <th className="px-4 py-3">สถานะ</th>
                <th className="px-4 py-3">เมื่อ</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-b border-gray-50 hover:bg-mist/40">
                  <td className="px-4 py-3 font-semibold text-primary-700">{b.booking_no}</td>
                  <td className="px-4 py-3"><p className="text-ink">{b.title}</p><p className="text-xs text-gray-400">{b.booking_type} · {b.visitor_count} ใบ</p></td>
                  <td className="px-4 py-3 text-gray-500">{b.contact_name ?? '-'}</td>
                  <td className="px-4 py-3 font-semibold text-ink">{formatTHB(b.total_amount)}</td>
                  <td className="px-4 py-3"><Badge status={b.status} /></td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(b.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {b.status === 'pending' && (
                        <button className="btn-soft text-xs" onClick={() => run(() => adminApi.approveBooking(b.id), 'อนุมัติแล้ว')}>อนุมัติ</button>
                      )}
                      {b.status === 'pending' && (
                        <button className="btn-outline text-xs" onClick={() => run(() => adminApi.rejectBooking(b.id, 'ไม่ผ่านอนุมัติ'), 'ปฏิเสธแล้ว')}>ปฏิเสธ</button>
                      )}
                      {['confirmed', 'completed'].includes(b.status) && (
                        <button className="btn-outline text-xs" onClick={() => run(() => adminApi.refundBooking(b.id), 'คืนเงินแล้ว')}>คืนเงิน</button>
                      )}
                      {['pending', 'pending_payment', 'confirmed'].includes(b.status) && (
                        <button className="btn-outline text-xs text-red-500" onClick={() => run(() => adminApi.cancelBooking(b.booking_no), 'ยกเลิกแล้ว')}>ยกเลิก</button>
                      )}
                      <Link to={`/admin/bookings/${b.booking_no}`} className="btn-soft text-xs">ดู</Link>
                    </div>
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