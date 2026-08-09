import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, Badge, Button, Field, Input, Select, Modal, PageLoader, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatTHB, formatDate } from '@/utils/format';

interface Coupon {
  id: number;
  code: string;
  type: string;
  value: number;
  min_order: number;
  max_use: number;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  scope: string | null;
}

export default function AdminCoupons() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ data: Coupon[] }>({ queryKey: ['admin-coupons'], queryFn: () => adminApi.coupons() });
  const coupons = data?.data ?? [];

  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ code: '', type: 'percent', value: '10', min_order: '0', max_use: '100', starts_at: '', expires_at: '', scope: 'all' });

  const save = async () => {
    try {
      await adminApi.createCoupon({
        code: form.code.toUpperCase(),
        type: form.type,
        value: Number(form.value) || 0,
        min_order: Number(form.min_order) || 0,
        max_use: Number(form.max_use) || 0,
        starts_at: form.starts_at ? `${form.starts_at}T00:00:00` : undefined,
        expires_at: form.expires_at ? `${form.expires_at}T23:59:59` : undefined,
        scope: form.scope,
      });
      qc.invalidateQueries({ queryKey: ['admin-coupons'] });
      setModal(false);
      toast.success('สร้างคูปองแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'สร้างไม่สำเร็จ');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-ink">คูปองส่วนลด</h1>
        <Button onClick={() => { setForm({ code: '', type: 'percent', value: '10', min_order: '0', max_use: '100', starts_at: '', expires_at: '', scope: 'all' }); setModal(true); }}>+ สร้างคูปอง</Button>
      </div>
      {isLoading ? (
        <PageLoader />
      ) : coupons.length === 0 ? (
        <EmptyState icon="🎟" title="ยังไม่มีคูปอง" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-lg font-extrabold tracking-wide text-primary-700">{c.code}</span>
                <Badge status={c.type === 'percent' ? 'active' : 'shipped'} />
              </div>
              <p className="mt-1 text-sm text-ink">{c.type === 'percent' ? `-${c.value}%` : `-${formatTHB(c.value)}`} {c.min_order > 0 ? `ขั้นต่ำ ${formatTHB(c.min_order)}` : ''}</p>
              <p className="text-xs text-gray-400">ใช้แล้ว {c.used_count}/{c.max_use}</p>
              <p className="text-xs text-gray-400">ใช้งานถึง {c.expires_at ? formatDate(c.expires_at) : 'ไม่จำกัด'}</p>
              <button className="btn-ghost mt-3 text-xs text-red-500" onClick={async () => {
                if (confirm('ลบคูปองนี้?')) { await adminApi.deleteCoupon(c.id); qc.invalidateQueries({ queryKey: ['admin-coupons'] }); toast.success('ลบแล้ว'); }
              }}>ลบ</button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="สร้างคูปองใหม่">
        <div className="grid gap-0">
          <Field label="รหัสคูปอง"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="เช่น SAVE20" /></Field>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="ประเภท">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="percent">เปอร์เซ็นต์</option><option value="fixed">จำนวนเงิน</option>
              </Select>
            </Field>
            <Field label="มูลค่า"><Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></Field>
            <Field label="ยอดขั้นต่ำ"><Input type="number" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} /></Field>
            <Field label="สูงสุดที่ใช้ได้"><Input type="number" value={form.max_use} onChange={(e) => setForm({ ...form, max_use: e.target.value })} /></Field>
            <Field label="เริ่ม (วันที่)"><Input type="date" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></Field>
            <Field label="หมดอายุ (วันที่)"><Input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></Field>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setModal(false)}>ยกเลิก</Button>
          <Button onClick={save}>สร้าง</Button>
        </div>
      </Modal>
    </div>
  );
}