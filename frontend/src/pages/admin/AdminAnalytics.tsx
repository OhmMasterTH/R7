import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, PageLoader, EmptyState, StatCard } from '@/components/ui';
import { formatDateTime } from '@/utils/format';

function safeJson(value: unknown): string {
  try {
    const parsed = JSON.parse(String(value));
    return typeof parsed === 'string' ? parsed : JSON.stringify(parsed);
  } catch {
    return String(value);
  }
}

interface Summary {
  totals: { total: number; visitors: number; pages: number; sessions: number; last_24h: number };
  byEvent: { event: string; count: number }[];
  byPage: { page: string; count: number }[];
  daily: { date: string; count: number }[];
}

const EVENT_LABELS: Record<string, string> = {
  page_view: 'เข้าชมหน้า',
  add_to_cart: 'เพิ่มลงตะกร้า',
  view_event: 'ดูกิจกรรม',
  view_product: 'ดูสินค้า',
  booking_start: 'เริ่มจอง',
  booking_created: 'สร้างการจอง',
  purchase: 'ซื้อสินค้า',
};

function labelFor(event: string): string {
  return EVENT_LABELS[event] ?? event;
}

export default function AdminAnalytics() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-analytics'], queryFn: adminApi.analytics });
  const { data: recentData } = useQuery({ queryKey: ['admin-analytics-recent'], queryFn: () => adminApi.analyticsRecent(50) });

  if (isLoading) return <PageLoader text="กำลังโหลดข้อมูลพฤติกรรมผู้เข้าชม…" />;

  const summary = (data?.data ?? {}) as Summary;
  const recent: Record<string, unknown>[] = recentData?.data ?? [];
  const totals = summary.totals ?? { total: 0, visitors: 0, pages: 0, sessions: 0, last_24h: 0 };
  const maxDaily = Math.max(1, ...summary.daily.map((d) => d.count));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">วิเคราะห์พฤติกรรมผู้เข้าชม</h1>
        <p className="mt-1 text-sm text-gray-500">
          ข้อมูลนี้มาจากผู้เข้าชมที่ยอมรับคุกกี้วิเคราะห์พฤติกรรมเท่านั้น (PDPA)
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="อีเวนต์ทั้งหมด" value={totals.total.toLocaleString('th-TH')} />
        <StatCard label="ผู้เข้าชมที่ไม่ซ้ำ" value={totals.visitors.toLocaleString('th-TH')} />
        <StatCard label="จำนวนเซสชัน" value={totals.sessions.toLocaleString('th-TH')} />
        <StatCard label="หน้ากระจาย" value={totals.pages.toLocaleString('th-TH')} />
        <StatCard label="อีเวนต์ 24 ชม." value={totals.last_24h.toLocaleString('th-TH')} accent="text-primary-500" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Daily trend */}
        <Card className="p-5">
          <p className="text-sm font-bold text-ink">แนวโน้ม 14 วันล่าสุด</p>
          {summary.daily.length === 0 ? (
            <p className="mt-6 text-sm text-gray-400">ยังไม่มีข้อมูล</p>
          ) : (
            <div className="mt-4 flex h-32 items-end gap-1">
              {summary.daily.map((d) => (
                <div key={d.date} className="group relative flex flex-1 flex-col items-center gap-1">
                  <span className="pointer-events-none absolute -top-7 whitespace-nowrap rounded bg-ink px-1.5 py-0.5 text-[10px] text-white opacity-0 transition group-hover:opacity-100">
                    {d.count}
                  </span>
                  <div className="w-full rounded-t bg-gradient-to-t from-primary-600 to-gold-400 transition group-hover:from-primary-700" style={{ height: `${Math.max(4, (d.count / maxDaily) * 100)}%` }} />
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* By event */}
        <Card className="p-5">
          <p className="text-sm font-bold text-ink">กิจกรรมที่เกิดขึ้น</p>
          {summary.byEvent.length === 0 ? (
            <p className="mt-6 text-sm text-gray-400">ยังไม่มีข้อมูล</p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-50">
              {summary.byEvent.slice(0, 8).map((e) => (
                <li key={e.event} className="flex items-center justify-between py-2">
                  <span className="text-sm text-gray-700">{labelFor(e.event)}</span>
                  <span className="badge bg-primary-50 text-primary-700">{e.count.toLocaleString('th-TH')}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Top pages */}
      <Card className="p-5">
        <p className="text-sm font-bold text-ink">หน้าที่เข้าชมมากที่สุด</p>
        {summary.byPage.length === 0 ? (
          <p className="mt-4 text-sm text-gray-400">ยังไม่มีข้อมูล</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
                  <th className="px-3 py-2">หน้า</th>
                  <th className="px-3 py-2 text-right">ครั้ง</th>
                </tr>
              </thead>
              <tbody>
                {summary.byPage.map((p) => (
                  <tr key={p.page} className="border-b border-gray-50">
                    <td className="px-3 py-2 font-mono text-xs text-gray-600">{p.page}</td>
                    <td className="px-3 py-2 text-right font-semibold text-primary-600">{p.count.toLocaleString('th-TH')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Recent events */}
      <Card className="p-0">
        <div className="border-b border-gray-100 px-5 py-4">
          <p className="text-sm font-bold text-ink">อีเวนต์ล่าสุด</p>
        </div>
        {recent.length === 0 ? (
          <div className="py-8">
            <EmptyState icon="📈" title="ยังไม่มีอีเวนต์" message="เมื่อผู้เข้าชมยอมรับคุกกี้วิเคราะห์ ข้อมูลจะแสดงที่นี่" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
                  <th className="px-5 py-3">เวลา</th>
                  <th className="px-5 py-3">กิจกรรม</th>
                  <th className="px-5 py-3">หมวด</th>
                  <th className="px-5 py-3">หน้า</th>
                  <th className="px-5 py-3">รายละเอียด</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r, i) => (
                  <tr key={i} className="border-b border-gray-50 hover:bg-mist/40">
                    <td className="px-5 py-2.5 whitespace-nowrap text-xs text-gray-500">{formatDateTime(String(r.created_at))}</td>
                    <td className="px-5 py-2.5 font-semibold text-gray-700">{labelFor(String(r.event))}</td>
                    <td className="px-5 py-2.5 text-xs text-gray-500">{r.category ? String(r.category) : '—'}</td>
                    <td className="px-5 py-2.5 font-mono text-xs text-gray-500">{r.page ? String(r.page) : '—'}</td>
                    <td className="max-w-xs truncate px-5 py-2.5 text-xs text-gray-500">{r.properties ? safeJson(r.properties) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
