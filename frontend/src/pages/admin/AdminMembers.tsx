import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, settingsApi } from '@/api';
import { Card, Badge, Button, Field, Input, Modal, PageLoader, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatDate } from '@/utils/format';
import type { Member, MemberTier } from '@/types';

export default function AdminMembers() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ data: Member[] }>({ queryKey: ['admin-members'], queryFn: () => adminApi.members() });
  const { data: tiersData } = useQuery({ queryKey: ['tiers'], queryFn: () => settingsApi.tiers() });
  const members = data?.data ?? [];
  const tiers: MemberTier[] = tiersData?.data ?? [];

  const [selected, setSelected] = useState<Member | null>(null);
  const [mode, setMode] = useState<'points' | 'tier' | 'password'>('points');
  const [delta, setDelta] = useState('100');
  const [note, setNote] = useState('');
  const [tierId, setTierId] = useState('');
  const [newPass, setNewPass] = useState('');

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-members'] });

  const open = (m: Member) => { setSelected(m); setMode('points'); setDelta('100'); setNote(''); setTierId(String(m.tier_id ?? tiers[0]?.id ?? '')); setNewPass(''); };

  const submit = async () => {
    if (!selected) return;
    try {
      if (mode === 'points') await adminApi.adjustPoints(selected.id, Number(delta) || 0, note || undefined);
      else if (mode === 'tier') await adminApi.setTier(selected.id, Number(tierId));
      else await adminApi.resetPassword(selected.id, newPass || 'Museam1234');
      invalidate();
      setSelected(null);
      toast.success('อัปเดตแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'ผิดพลาด');
    }
  };

  const nameOf = (m: Member) => [m.first_name, m.last_name].filter(Boolean).join(' ') || m.user?.email || m.member_no;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">สมาชิก</h1>
      {isLoading ? (
        <PageLoader />
      ) : members.length === 0 ? (
        <EmptyState icon="👥" title="ยังไม่มีสมาชิก" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
                <th className="px-4 py-3">หมายเลข</th><th className="px-4 py-3">ชื่อ</th><th className="px-4 py-3">อีเมล</th><th className="px-4 py-3">ระดับ</th><th className="px-4 py-3">คะแนน</th><th className="px-4 py-3">สมัครเมื่อ</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} onClick={() => open(m)} className="cursor-pointer border-b border-gray-50 hover:bg-mist/40">
                  <td className="px-4 py-3 font-semibold text-primary-700">{m.member_no}</td>
                  <td className="px-4 py-3 text-ink">{nameOf(m)}</td>
                  <td className="px-4 py-3 text-gray-500">{m.user?.email ?? '-'}</td>
                  <td className="px-4 py-3"><Badge status="active" /></td>
                  <td className="px-4 py-3 font-semibold">{m.total_points}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDate(m.created_at as string)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={`จัดการสมาชิก ${selected ? nameOf(selected) : ''}`}>
        <div className="mb-4 flex gap-2">
          {[{ k: 'points', l: 'คะแนน' }, { k: 'tier', l: 'ระดับ' }, { k: 'password', l: 'รหัสผ่าน' }].map((m) => (
            <button key={m.k} onClick={() => setMode(m.k as typeof mode)} className={`btn ${mode === m.k ? 'btn-primary' : 'btn-outline'}`}>{m.l}</button>
          ))}
        </div>
        {mode === 'points' && (
          <div className="space-y-3">
            <p className="text-sm text-ink">คะแนนปัจจุบัน: <b>{selected?.total_points}</b></p>
            <Field label="จำนวนคะแนน (+/-)"><Input type="number" value={delta} onChange={(e) => setDelta(e.target.value)} /></Field>
            <Field label="หมายเหตุ"><Input value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          </div>
        )}
        {mode === 'tier' && (
          <Field label="ระดับสมาชิก">
            <select className="input" value={tierId} onChange={(e) => setTierId(e.target.value)}>
              {tiers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.min_points}+ คะแนน)</option>)}
            </select>
          </Field>
        )}
        {mode === 'password' && (
          <Field label="รหัสผ่านใหม่"><Input value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="ค่าเริ่มต้น Museam1234" /></Field>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setSelected(null)}>ปิด</Button>
          <Button onClick={submit}>บันทึก</Button>
        </div>
      </Modal>
    </div>
  );
}