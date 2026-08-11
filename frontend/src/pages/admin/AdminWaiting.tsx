import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { getApiErrorMessage } from '@/api/client';
import { Card, Badge, Button, PageLoader, EmptyState, Modal, Spinner } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatDateTime, formatDate, formatTime, formatTHB } from '@/utils/format';
import type { WaitingEntry, EventRound } from '@/types';

interface BookingCard {
  id: number;
  token: string;
  qr: string;
}

interface AvailableRound extends EventRound {
  remaining: number;
}

export default function AdminWaiting() {
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [card, setCard] = useState<BookingCard | null>(null);
  const [redeemingId, setRedeemingId] = useState<number | null>(null);
  const [roundsFor, setRoundsFor] = useState<WaitingEntry | null>(null);
  const [rounds, setRounds] = useState<AvailableRound[]>([]);
  const [roundsLoading, setRoundsLoading] = useState(false);
  const [selectedRound, setSelectedRound] = useState<number | null>(null);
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
      toast.error(getApiErrorMessage(e));
    }
  };

  const showCard = async (id: number) => {
    try {
      const r = await adminApi.waitingCard(id);
      setCard(r.data as BookingCard);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    }
  };

  const openRedeem = async (w: WaitingEntry) => {
    setRoundsFor(w);
    setSelectedRound(null);
    setRounds([]);
    setRoundsLoading(true);
    try {
      const r = await adminApi.waitingRounds(w.id);
      const list = (r.data ?? []) as AvailableRound[];
      setRounds(list);
      if (list.length > 0) setSelectedRound(list[0].id);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
      setRoundsFor(null);
    } finally {
      setRoundsLoading(false);
    }
  };

  const redeem = async (id: number) => {
    setRedeemingId(id);
    try {
      const r = await adminApi.waitingRedeem(id, selectedRound ?? undefined);
      const b = r.data as { booking_no?: string };
      qc.invalidateQueries({ queryKey: ['admin-waiting'] });
      setRoundsFor(null);
      toast.success(b?.booking_no ? `สร้างการจอง ${b.booking_no} สำเร็จ` : 'สร้างการจองสำเร็จ');
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setRedeemingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">Waiting List</h1>
      <div className="flex gap-2">
        {[{ v: '', l: 'ทั้งหมด' }, { v: 'waiting', l: 'รอคิว' }, { v: 'reserved', l: 'จองที่นั่ง' }, { v: 'notified', l: 'แจ้งแล้ว' }, { v: 'redeemed', l: 'สร้างตั๋วแล้ว' }, { v: 'expired', l: 'หมดอายุ' }].map((s) => (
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
                {(w.status === 'notified' || w.status === 'reserved') && (
                  <>
                    <Button variant="soft" onClick={() => void showCard(w.id)}>บัตรการจอง</Button>
                    <Button variant="primary" disabled={redeemingId === w.id} onClick={() => void openRedeem(w)}>
                      {redeemingId === w.id ? 'กำลังสร้าง…' : 'สร้างการจอง'}
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={card !== null} onClose={() => setCard(null)}>
        {card && (
          <div className="text-center">
            <h3 className="mb-1 text-xl font-extrabold text-ink">บัตรการจอง</h3>
            <p className="mb-4 text-sm text-gray-500">ให้ผู้เข้าชมนำ QR นี้ไปแสดงที่ทางเข้าพิพิธภัณฑ์เพื่อแลกเป็นตั๋ว</p>
            <img src={card.qr} alt="บัตรการจอง" className="mx-auto h-56 w-56 rounded-xl border border-gray-200 bg-white p-2" />
            <p className="mt-3 font-mono text-sm font-semibold text-ink">{card.token}</p>
            <Button className="mt-6 w-full" onClick={() => setCard(null)}>ปิด</Button>
          </div>
        )}
      </Modal>

      <Modal open={roundsFor !== null} onClose={() => setRoundsFor(null)} title="เลือกการจอง" wide>
        {roundsFor && (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">
              {roundsFor.name ?? 'ไม่ระบุชื่อ'} ต้องการเข้าร่วม <b>{roundsFor.event_title}</b> จำนวน <b>{roundsFor.quantity}</b> คน — เลือกรอบที่ว่างเพื่อสร้างการจอง
            </p>

            {roundsLoading ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : rounds.length === 0 ? (
              <EmptyState icon="🗓" title="ไม่พบรอบที่ว่าง" message="นิทรรศการนี้ยังไม่มีรอบที่เปิดรับและมีที่นั่งเพียงพอสำหรับจำนวนคนนี้" />
            ) : (
              <div className="space-y-2">
                {rounds.map((r) => {
                  const selected = selectedRound === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setSelectedRound(r.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${selected ? 'border-gold-500 bg-gold-50 ring-1 ring-gold-500' : 'border-gray-200 hover:border-gold-300'}`}
                    >
                      <div>
                        <p className="font-semibold text-ink">{formatDate(r.date)} {r.label && `· ${r.label}`}</p>
                        <p className="text-xs text-gray-500">
                          {formatTime(r.start_time)}–{formatTime(r.end_time)} น. · ราคา {formatTHB(Number(r.price ?? 0))} · เหลือ {r.remaining} ที่
                        </p>
                      </div>
                      <span className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border ${selected ? 'border-gold-500 bg-gold-500 text-white' : 'border-gray-300'}`}>
                        {selected && '✓'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setRoundsFor(null)}>ยกเลิก</Button>
              <Button
                variant="primary"
                disabled={!selectedRound || redeemingId === roundsFor.id}
                onClick={() => void redeem(roundsFor.id)}
              >
                {redeemingId === roundsFor.id ? 'กำลังสร้าง…' : 'ยืนยันสร้างการจอง'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
