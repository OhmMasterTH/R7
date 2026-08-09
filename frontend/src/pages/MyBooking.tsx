import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { memberApi } from '@/api';
import { Card, Badge, EmptyState, PageLoader } from '@/components/ui';
import { formatTHB, formatDateTime } from '@/utils/format';
import type { Booking } from '@/types';

export default function MyBooking() {
  const { data, isLoading } = useQuery({ queryKey: ['my-bookings'], queryFn: () => memberApi.bookings() });
  const bookings: Booking[] = data?.data ?? [];

  return (
    <div className="container-museam py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-ink">การจองของฉัน</h1>
        <Link to="/exhibitions" className="btn-primary">จองใหม่</Link>
      </div>
      {isLoading ? (
        <PageLoader />
      ) : bookings.length === 0 ? (
        <EmptyState icon="🗓" title="ยังไม่มีการจอง" message="เลือกนิทรรศการหรือเวิร์กชอปที่สนใจแล้วเริ่มจองได้เลย" action={<Link to="/exhibitions" className="btn-primary">เริ่มจอง</Link>} />
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <Link key={b.id} to={`/booking/${b.booking_no}`} className="block">
              <Card className="p-5 transition hover:shadow-lift">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">{b.title}</p>
                    <p className="text-xs text-gray-400">{b.booking_no} · {formatDateTime(b.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-primary-600">{formatTHB(b.total_amount)}</span>
                    <Badge status={b.status} />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-400">
                  <span>{b.booking_type === 'group' ? 'กลุ่ม' : b.booking_type === 'family' ? 'ครอบครัว' : 'บุคคล'}</span>
                  <span>{b.visitor_count} ใบ</span>
                  <span>การชำระ: <Badge status={b.payment_status} /></span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}