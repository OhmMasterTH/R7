import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, StatCard, PageLoader, Button, Select, EmptyState } from '@/components/ui';
import { formatDate, formatTime } from '@/utils/format';

interface NoShowItem {
  ticket_no: string;
  visitor_name: string | null;
  visitor_email: string | null;
  booking_no: string;
  contact_phone: string | null;
}

interface RoundRow {
  round_id: number;
  event_id: number;
  event_title: string;
  event_type: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  round_label: string | null;
  capacity: number;
  booked: number;
  round_status: string;
  checked_in: number;
  remaining: number;
  cancelled: number;
  expired: number;
  total_tickets: number;
  no_show: NoShowItem[];
  no_show_count: number;
}

interface AttendanceData {
  rounds: RoundRow[];
  by_date: Array<Record<string, number | string>>;
  totals: { capacity: number; booked: number; checked_in: number; remaining: number; cancelled: number; expired: number };
}

function localDateKey(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function RoundCard({ round }: { round: RoundRow }) {
  const [showList, setShowList] = useState(false);
  const expected = Math.max(0, round.booked);
  const progress = expected > 0 ? Math.min(100, Math.round((round.checked_in / expected) * 100)) : 0;
  const label = [round.round_label, round.start_time ? formatTime(round.start_time) : ''].filter(Boolean).join(' · ') || '—';

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{formatDate(round.date)}</p>
          <p className="mt-0.5 font-bold text-ink">{round.event_title}</p>
          <p className="text-sm text-gray-500">{label}</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-500">
            จองแล้ว <b className="text-ink">{round.booked}</b>/{round.capacity}
          </span>
          <span className="text-emerald-600">
            เข้าแล้ว <b>{round.checked_in}</b>
          </span>
          {round.remaining > 0 && (
            <span className="text-amber-600">
              ยังไม่มา <b>{round.remaining}</b>
            </span>
          )}
          {round.cancelled > 0 && (
            <span className="text-red-500">
              ยกเลิก <b>{round.cancelled}</b>
            </span>
          )}
        </div>
      </div>

      <div className="px-4 py-3">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-xs text-gray-400">
          <span>เช็คอินแล้ว {progress}%</span>
          <span>{round.checked_in}/{expected} คน</span>
        </div>
      </div>

      {round.no_show_count > 0 && (
        <div className="border-t border-gray-100">
          <button
            onClick={() => setShowList((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-amber-600 hover:bg-amber-50"
          >
            <span>รายชื่อที่ยังไม่มาเช็คอิน ({round.no_show_count} คน)</span>
            <span>{showList ? '▲' : '▼'}</span>
          </button>
          {showList && (
            <div className="overflow-x-auto px-4 pb-4">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                    <th className="py-2 pr-3 font-semibold">ชื่อผู้เข้าชม</th>
                    <th className="py-2 pr-3 font-semibold">ตั๋ว</th>
                    <th className="py-2 pr-3 font-semibold">เลขจอง</th>
                    <th className="py-2 font-semibold">โทรศัพท์</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {round.no_show.map((p) => (
                    <tr key={p.ticket_no}>
                      <td className="py-2 pr-3 font-medium text-ink">
                        {p.visitor_name || '—'}
                        {p.visitor_email && <span className="block text-xs font-normal text-gray-400">{p.visitor_email}</span>}
                      </td>
                      <td className="py-2 pr-3 text-gray-600">{p.ticket_no}</td>
                      <td className="py-2 pr-3 text-gray-600">{p.booking_no}</td>
                      <td className="py-2 text-gray-600">{p.contact_phone || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function Attendance() {
  const [date, setDate] = useState(localDateKey());
  const [eventId, setEventId] = useState('');
  const [live, setLive] = useState(false);

  const eventsQuery = useQuery<{ data: Array<{ id: number; title: string; type: string }> }>({
    queryKey: ['admin-events'],
    queryFn: () => adminApi.events(),
  });

  const query = useQuery<{ data: AttendanceData }>({
    queryKey: ['attendance', date, eventId],
    queryFn: () =>
      adminApi.attendance({
        date: date || undefined,
        event_id: eventId ? Number(eventId) : undefined,
      }),
    refetchInterval: live ? 15000 : false,
  });

  const data = query.data?.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-ink">ยอดผู้ชมรายรอบ (เช็คอิน)</h1>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input"
          />
          {date && (
            <Button variant="outline" onClick={() => setDate('')}>
              ทุกวัน
            </Button>
          )}
          <Select value={eventId} onChange={(e) => setEventId(e.target.value)} className="w-56">
            <option value="">นิทรรศการ / เวิร์กชอปทั้งหมด</option>
            {(eventsQuery.data?.data ?? []).map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </Select>
          <label className="flex cursor-pointer items-center gap-2 rounded-default border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600">
            <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} />
            อัปเดตอัตโนมัติ
          </label>
        </div>
      </div>

      {query.isLoading ? (
        <PageLoader />
      ) : !data ? (
        <EmptyState title="ไม่พบข้อมูล" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="จำนวนรอบ" value={String(data.rounds.length)} icon="🕐" />
            <StatCard label="จองแล้ว" value={String(data.totals.booked)} icon="🗓" />
            <StatCard label="เช็คอินแล้ว" value={String(data.totals.checked_in)} icon="✓" accent="text-emerald-500" />
            <StatCard label="ยังไม่มา" value={String(data.totals.remaining)} icon="⏳" accent="text-amber-500" />
            <StatCard label="ยกเลิก" value={String(data.totals.cancelled)} icon="✕" accent="text-red-400" />
          </div>

          {data.rounds.length === 0 ? (
            <EmptyState icon="🎟" title="ไม่มีรอบในวันนี้" message="เลือกวันหรือนิทรรศการอื่นเพื่อดูข้อมูล" />
          ) : (
            <div className="space-y-3">
              {data.by_date.map((d) => (
                <div key={String(d.date)}>
                  <h2 className="mb-2 mt-4 text-sm font-bold uppercase tracking-wide text-gray-400">
                    {formatDate(String(d.date))} · {String(d.rounds_count)} รอบ · เช็คอินแล้ว {String(d.checked_in)} / {String(d.booked)}
                  </h2>
                  <div className="space-y-3">
                    {data.rounds.filter((r) => r.date === d.date).map((r) => (
                      <RoundCard key={r.round_id} round={r} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
