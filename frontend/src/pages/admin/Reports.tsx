import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, Button, Input, PageLoader, EmptyState } from '@/components/ui';
import { formatTHB, formatDateTime } from '@/utils/format';

const rowsToTsv = (rows: Record<string, unknown>[]) => {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [cols.join('\t'), ...rows.map((r) => cols.map((c) => esc(r[c])).join('\t'))].join('\n');
};

export default function Reports() {
  const [tab, setTab] = useState<'bookings' | 'sales' | 'checkins' | 'waiting' | 'points'>('bookings');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');

  const queryFn = () => {
    const params = { from: from || undefined, to: to || undefined, status: status || undefined };
    if (tab === 'bookings') return adminApi.reportBookings(params);
    if (tab === 'sales') return adminApi.reportSales({ from: params.from, to: params.to });
    if (tab === 'checkins') return adminApi.reportCheckins({ from: params.from, to: params.to });
    if (tab === 'waiting') return adminApi.reportWaiting();
    return adminApi.reportPoints();
  };

  const { data, isLoading, refetch } = useQuery({ queryKey: ['reports', tab, from, to, status], queryFn });
  const rows: Record<string, unknown>[] = data?.data ?? [];

  const download = () => {
    const tsv = rowsToTsv(rows);
    const blob = new Blob(['\ufeff' + tsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${tab}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const colLabel: Record<string, (v: unknown) => string> = {
    total: (v) => formatTHB(Number(v) || 0),
    total_amount: (v) => formatTHB(Number(v) || 0),
    subtotal: (v) => formatTHB(Number(v) || 0),
    created_at: (v) => formatDateTime(String(v)),
    paid_at: (v) => formatDateTime(String(v)),
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-ink">รายงาน</h1>
        <div className="flex items-center gap-2">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <Button variant="outline" onClick={() => refetch()}>โหลด</Button>
          <Button onClick={download} disabled={!rows.length}>ดาวน์โหลด CSV</Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[{ k: 'bookings', l: 'การจอง' }, { k: 'sales', l: 'ยอดขาย' }, { k: 'checkins', l: 'เช็คอิน' }, { k: 'waiting', l: 'Waiting' }, { k: 'points', l: 'คะแนน' }].map((t) => (
          <button key={t.k} onClick={() => setTab(t.k as typeof tab)} className={`btn ${tab === t.k ? 'btn-primary' : 'btn-outline'}`}>{t.l}</button>
        ))}
        {tab === 'bookings' && (
          <select className="input ml-2 w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">ทุกสถานะ</option>
            <option value="pending">รออนุมัติ</option><option value="confirmed">ยืนยันแล้ว</option><option value="completed">เสร็จสิ้น</option><option value="cancelled">ยกเลิก</option>
          </select>
        )}
      </div>

      {isLoading ? (
        <PageLoader />
      ) : rows.length === 0 ? (
        <EmptyState icon="📊" title="ไม่มีข้อมูลสำหรับเงื่อนไขนี้" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
                {Object.keys(rows[0]).map((c) => <th key={c} className="px-4 py-3">{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-gray-50 hover:bg-mist/40">
                  {Object.entries(r).map(([c, v]) => <td key={c} className="px-4 py-2 text-gray-700">{colLabel[c] ? colLabel[c](v) : String(v ?? '')}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}