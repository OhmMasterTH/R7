import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, Badge, Button, PageLoader, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatDateTime } from '@/utils/format';
import type { WaitingEntry } from '@/types';

export default function AdminWaiting() {
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const { data, isLoading } = useQuery<{ data: WaitingEntry[] }>({
    queryKey: ['admin-waiting', status],
    queryFn: () => adminApi.waiting().then((r) => ({ data: (r.data as WaitingEntry[]).filter((w) => !status || w.status === status) })),
  });
  const entries = data?.data ?? [];

  const act = async (id: number, action: string, okMsg: string) => {
    try {
      await adminApi.waitingAction(id, action);
      qc.invalidateQueries({ queryKey: ['admin-waiting'] });
      toast.success(okMsg);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'ผิดพลาด');
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">Waiting List</h1>
      <div className="flex gap-2">
        {[{ v: '', l: 'ทั้งหมด' }, { v: 'waiting', l: 'รอคิว' }, { v: 'reserved', l: 'จองที่นั่ง' }, { v: 'notified', l: 'แจ้งแล้ว' }, { v: 'expired', l: 'หมดอายุ' }].map((s) => (
          <button key={s.v} onClick={() => setStatus(s.v)} className={`btn ${status === s.v ? 'btn-primary' : 'btn-outline'}`}>{s.l}</button>
        ))}
      </div>
      {isLoading ? (
        <PageLoader />
      ) : entries.length === 0 ? (
        <EmptyState icon="⏳" title="รายการว่างในคิว" />
      ) : (
        <div className="space-y-3">
          {entries.map((w) => (
            <Card key={w.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold text-ink">{w.name ?? 'ไม่ระบุชื่อ'} <span className="text-xs font-normal text-gray-400">#{w.position}</span></p>
                <p className="text-xs text-gray-400">{w.event_title} · {w.email ?? '-'} · {w.phone ?? '-'} · {w.quantity} คน</p>
                <p className="text-xs text-gray-400">ลงชื่อ {formatDateTime(w.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge status={w.status} />
                {w.status === 'waiting' && (
                  <>
                    <Button variant="soft" onClick={() => act(w.id, 'reserve', 'จองที่นั่งแล้ว')}>จองที่นั่ง</Button>
                    <Button variant="ghost" onClick={() => act(w.id, 'notify', 'แจ้งเตือนแล้ว')}>แจ้งเตือน</Button>
                    <Button variant="ghost" onClick={() => act(w.id, 'skip', 'ข้ามแล้ว')}>ข้าม</Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}