import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { bookingApi } from '@/api';
import { Card, Badge, PageLoader } from '@/components/ui';
import { formatTHB, formatDateTime } from '@/utils/format';
import type { Booking } from '@/types';

interface BookingItemDetail {
  id: number;
  event_title: string;
  event_type?: string;
  date: string | null;
  start_time: string | null;
  round_label: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
}

interface BookingVisitor {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
}

interface BookingTicket {
  id: number;
  ticket_no: string;
  status: string;
  event_title: string | null;
  date: string | null;
  visitor_name?: string | null;
}

interface BookingPayment {
  id: number;
  payment_no: string;
  method: string;
  amount: number;
  status: string;
  ref: string | null;
  paid_at: string | null;
}

interface BookingDetailResponse {
  id: number;
  booking_no: string;
  booking_type: string;
  title: string;
  status: string;
  total_amount: number;
  discount: number;
  coupon_code: string | null;
  payment_status: string;
  visitor_count: number;
  expires_at: string | null;
  items: BookingItemDetail[];
  visitors: BookingVisitor[];
  tickets: BookingTicket[];
  payments: BookingPayment[];
  qr?: { payload: string; image: string } | null;
}

export default function BookingDetail() {
  const { bookingNo } = useParams();
  const qc = useQueryClient();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['booking-detail', bookingNo],
    queryFn: () => bookingApi.detail(bookingNo!).then((r) => r.data as BookingDetailResponse),
    enabled: !!bookingNo,
  });

  const cancelMutation = useMutation({
    mutationFn: () => bookingApi.cancel(bookingNo!),
    onSuccess: () => {
      setConfirmCancel(false);
      qc.invalidateQueries({ queryKey: ['booking-detail', bookingNo] });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
    },
  });

  if (isLoading || !data) return <div className="container-museam py-10"><PageLoader /></div>;

  const { booking_no, title, status, total_amount, discount, coupon_code, items, visitors, tickets, payments, expires_at, qr } = data;
  const booking = data as unknown as Booking;
  const payment = payments[0];
  const subtotal = total_amount + discount;

  const downloadPdf = async (ticketId: number) => {
    const blob = await bookingApi.ticketPdf(booking_no, ticketId);
    const url = URL.createObjectURL(blob as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ticket-${ticketId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container-museam max-w-4xl py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">{title}</h1>
          <p className="text-sm text-gray-400">{booking_no}</p>
        </div>
        <Badge status={status} />
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-6 md:col-span-2">
          <Card className="p-5">
            <h2 className="mb-3 font-bold text-ink">รายการ</h2>
            <div className="space-y-2">
              {items.map((it) => (
                <div key={it.id} className="flex items-center justify-between border-b border-gray-50 pb-2 text-sm">
                  <div>
                    <p className="font-medium text-ink">{it.event_title}</p>
                    <p className="text-xs text-gray-400">
                      {it.date ? formatDateTime(it.date) : '-'}
                      {it.round_label ? ` · ${it.round_label}` : it.start_time ? ` · ${it.start_time}` : ''}
                      {' · '}{it.quantity} ใบ
                    </p>
                  </div>
                  <span className="font-semibold text-ink">{formatTHB(it.line_total)}</span>
                </div>
              ))}
            </div>
          </Card>

          {visitors.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 font-bold text-ink">ผู้ร่วมเข้าใช้บริการ</h2>
              <div className="space-y-2 text-sm">
                {visitors.map((v) => (
                  <div key={v.id} className="flex justify-between">
                    <span className="text-ink">{v.name}</span>
                    <span className="text-gray-400">{v.email ?? v.phone ?? ''}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tickets.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-3 font-bold text-ink">ตั๋วอิเล็กทรอนิกส์</h2>
              {qr && (
                <div className="mb-4 rounded-default border border-gray-100 bg-white p-4 text-center">
                  <p className="text-xs font-semibold text-ink">QR Code สำหรับเข้าพิพิธภัณฑ์</p>
                  <p className="mb-2 text-xs text-gray-400">แสดง QR นี้ที่ทางเข้าเพื่อเช็คอิน (ใช้ได้ทุกตั๋วในการจองนี้)</p>
                  <img src={qr.image} alt={`QR ${booking_no}`} className="mx-auto h-64 w-64 rounded-xl border border-gray-100 p-2" />
                  <p className="mt-2 font-mono text-xs text-gray-400">{qr.payload}</p>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {tickets.map((t) => (
                  <div key={t.id} className="rounded-default border border-gray-100 p-4">
                    <p className="text-sm font-bold text-ink">{t.ticket_no}</p>
                    <p className="text-xs text-gray-400">{t.event_title ?? ''} {t.date ? `· ${formatDateTime(t.date)}` : ''}</p>
                    <p className="mt-1 text-xs"><Badge status={t.status} /></p>
                    <button onClick={() => downloadPdf(t.id)} className="btn-soft mt-3 w-full text-xs">ดาวน์โหลด PDF</button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {status === 'pending_payment' && expires_at && (
            <Card className="border-primary-200 bg-primary-50 p-5">
              <p className="font-semibold text-primary-700">รอชำระเงิน</p>
              <p className="mt-1 text-sm text-primary-600">ยอดคงค้าง {formatTHB(total_amount)} · ต้องชำระก่อน {formatDateTime(expires_at)} มิฉะนั้นการจองจะถูกยกเลิก</p>
              <Link to={`/checkout?booking=${booking_no}`} className="btn-primary mt-3 inline-block">ไปชำระเงิน</Link>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-3 font-bold text-ink">สรุปค่าใช้จ่าย</h2>
            <div className="space-y-1 text-sm text-gray-500">
              <p className="flex justify-between"><span>ค่าบัตร</span><span>{formatTHB(subtotal)}</span></p>
              {discount > 0 && (
                <p className="flex justify-between text-primary-600"><span>ส่วนลด{coupon_code ? ` (${coupon_code})` : ''}</span><span>-{formatTHB(discount)}</span></p>
              )}
              <p className="flex justify-between border-t border-gray-100 pt-2 text-base font-extrabold text-ink"><span>รวม</span><span>{formatTHB(total_amount)}</span></p>
            </div>
          </Card>

          {payment && (
            <Card className="p-5">
              <h2 className="mb-3 font-bold text-ink">การชำระเงิน</h2>
              <p className="text-sm text-gray-500">ช่องทาง: <span className="text-ink">{payment.method}</span></p>
              <p className="text-sm text-gray-500">อ้างอิง: <span className="text-ink">{payment.ref ?? '-'}</span></p>
              {payment.paid_at && <p className="text-sm text-gray-500">ชำระเมื่อ: <span className="text-ink">{formatDateTime(payment.paid_at)}</span></p>}
            </Card>
          )}

          {!['cancelled', 'completed', 'refunded'].includes(status) && (
            <Card className="p-5">
              {!confirmCancel ? (
                <button onClick={() => setConfirmCancel(true)} className="btn-outline w-full text-center text-red-500">
                  ยกเลิกการจอง
                </button>
              ) : (
                <div>
                  <p className="mb-3 text-sm leading-relaxed text-gray-500">
                    ยืนยันยกเลิกการจองนี้? ที่นั่งจะถูกปล่อยกลับให้ผู้รอคิว หากชำระเงินแล้วการคืนเงินขึ้นอยู่กับเงื่อนไขของพิพิธภัณฑ์
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmCancel(false)} disabled={cancelMutation.isPending} className="btn-outline flex-1 text-center text-sm">
                      ปิด
                    </button>
                    <button
                      onClick={() => cancelMutation.mutate()}
                      disabled={cancelMutation.isPending}
                      className="btn-danger flex-1 text-center text-sm"
                    >
                      {cancelMutation.isPending ? 'กำลังยกเลิก…' : 'ยืนยันยกเลิก'}
                    </button>
                  </div>
                </div>
              )}
              {cancelMutation.isError ? (
                <p className="mt-2 text-xs text-red-500">{(cancelMutation.error as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'ยกเลิกไม่สำเร็จ กรุณาลองใหม่'}</p>
              ) : null}
              {cancelMutation.isSuccess ? <p className="mt-2 text-xs text-emerald-600">ยกเลิกการจองแล้ว</p> : null}
            </Card>
          )}

          <Link to="/my-booking" className="btn-outline w-full text-center">← กลับรายการจอง</Link>
        </div>
      </div>
    </div>
  );
}