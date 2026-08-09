import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import Chart from 'chart.js/auto';
import { adminApi } from '@/api';
import { Card, StatCard, PageLoader } from '@/components/ui';
import { formatTHB } from '@/utils/format';
import type { DashboardData } from '@/types';

function LineChart({ labels, values, title }: { labels: string[]; values: number[]; title: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = new Chart(ref.current, {
      type: 'line',
      data: { labels, datasets: [{ label: title, data: values, borderColor: '#3CB371', backgroundColor: 'rgba(60,179,113,0.12)', fill: true, tension: 0.3, pointRadius: 2 }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
    });
    return () => chart.destroy();
  }, [labels, values, title]);
  return <canvas ref={ref} />;
}

function BarChart({ labels, values, title, color = '#3CB371' }: { labels: string[]; values: number[]; title: string; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = new Chart(ref.current, {
      type: 'bar',
      data: { labels, datasets: [{ label: title, data: values, backgroundColor: color }] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
    });
    return () => chart.destroy();
  }, [labels, values, title, color]);
  return <canvas ref={ref} />;
}

export default function Dashboard() {
  const { data, isLoading } = useQuery<{ data: DashboardData }>({ queryKey: ['admin-dashboard'], queryFn: () => adminApi.dashboard() });
  const d = data?.data;

  if (isLoading || !d) return <PageLoader />;
  const { cards, charts } = d;

  const revenueDays = charts.revenue_by_day.map((r) => r.date.slice(5));
  const revenueValues = charts.revenue_by_day.map((r) => r.value);
  const bookingsDays = charts.bookings_by_day.map((r) => r.date.slice(5));
  const bookingsValues = charts.bookings_by_day.map((r) => r.value);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-ink">ภาพรวม</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="ผู้เข้าชมวันนี้" value={String(cards.today_visitors)} icon="🎟" />
        <StatCard label="การจองวันนี้" value={String(cards.today_bookings)} icon="🗓" />
        <StatCard label="ยอดขายวันนี้" value={formatTHB(cards.today_sales)} icon="💰" />
        <StatCard label="สต็อกที่รออนุมัติ" value={String(cards.pending_approval)} icon="🕓" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Waiting List" value={String(cards.waiting_list)} icon="⏳" />
        <StatCard label="สมาชิกทั้งหมด" value={String(cards.total_members)} icon="👥" />
        <StatCard label="รายได้รวม" value={formatTHB(cards.total_revenue)} icon="🏦" />
        <Link to="/admin/reports" className="rounded-default border border-gray-100 p-4 text-center text-sm font-medium text-primary-600 hover:border-primary-300">
          ดูรายงาน →
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 font-bold text-ink">รายได้ 14 วันล่าสุด</h2>
          <div className="h-56"><LineChart labels={revenueDays} values={revenueValues} title="รายได้" /></div>
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-bold text-ink">การจอง 14 วันล่าสุด</h2>
          <div className="h-56"><LineChart labels={bookingsDays} values={bookingsValues} title="การจอง" /></div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="mb-3 font-bold text-ink">นิทรรศการยอดนิยม</h2>
          <BarChart labels={charts.top_exhibitions.map((r) => r.title).map((t) => t.slice(0, 14))} values={charts.top_exhibitions.map((r) => r.value)} title="การจอง" color="#5B8FF9" />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-bold text-ink">เวิร์กชอปยอดนิยม</h2>
          <BarChart labels={charts.top_workshops.map((r) => r.title).map((t) => t.slice(0, 14))} values={charts.top_workshops.map((r) => r.value)} title="การจอง" color="#F6BD16" />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-bold text-ink">สินค้าขายดี</h2>
          <BarChart labels={charts.top_products.map((r) => r.title).map((t) => t.slice(0, 14))} values={charts.top_products.map((r) => r.value)} title="ชิ้น" color="#E8684A" />
        </Card>
      </div>
    </div>
  );
}