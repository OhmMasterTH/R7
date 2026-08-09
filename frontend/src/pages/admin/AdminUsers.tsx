import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, Badge, Button, Field, Input, Select, Modal, PageLoader, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatDateTime } from '@/utils/format';

interface Role { id: number; code: string; name: string }
interface AdminUser { id: number; email: string | null; full_name: string; phone: string | null; role_id: number; is_active: number; provider: string | null; created_at: string }

export default function AdminUsers() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ data: AdminUser[] }>({ queryKey: ['admin-users'], queryFn: () => adminApi.users() });
  const { data: rolesData } = useQuery({ queryKey: ['admin-roles'], queryFn: () => adminApi.roles() });
  const users = (data?.data ?? []) as AdminUser[];
  const roles: Role[] = rolesData?.data ?? [];

  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ full_name: '', email: '', phone: '', password: '', role_code: 'staff' });

  const create = async () => {
    try {
      await adminApi.createUser({ full_name: form.full_name, email: form.email || undefined, phone: form.phone || undefined, password: form.password || undefined, role_code: form.role_code });
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setModal(false);
      toast.success('สร้างผู้ใช้งานแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'สร้างไม่สำเร็จ');
    }
  };

  const toggle = async (id: number, on: boolean) => {
    try {
      await adminApi.toggleUser(id);
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success(on ? 'ปิดใช้งานแล้ว' : 'เปิดใช้งานแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'ผิดพลาด');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-ink">ผู้ใช้งาน (เจ้าหน้าที่)</h1>
        <Button onClick={() => { setForm({ full_name: '', email: '', phone: '', password: '', role_code: 'staff' }); setModal(true); }}>+ เพิ่มผู้ใช้</Button>
      </div>
      {isLoading ? (
        <PageLoader />
      ) : users.length === 0 ? (
        <EmptyState icon="👤" title="ไม่มีผู้ใช้" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400">
                <th className="px-4 py-3">ชื่อ</th><th className="px-4 py-3">อีเมล</th><th className="px-4 py-3">บทบาท</th><th className="px-4 py-3">สถานะ</th><th className="px-4 py-3">สมัครเมื่อ</th><th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-gray-50 hover:bg-mist/40">
                  <td className="px-4 py-3 font-medium text-ink">{u.full_name}</td>
                  <td className="px-4 py-3 text-gray-500">{u.email ?? '-'}</td>
                  <td className="px-4 py-3"><Badge status="active" /></td>
                  <td className="px-4 py-3"><Badge status={u.is_active ? 'active' : 'cancelled'} /></td>
                  <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <button className="btn-ghost text-xs text-primary-600" onClick={() => toggle(u.id, !!u.is_active)}>
                      {u.is_active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="เพิ่มผู้ใช้งาน">
        <div className="space-y-3">
          <Field label="ชื่อ-นามสกุล"><Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
          <Field label="อีเมล (ไม่บังคับ)"><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="เบอร์โทร"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="รหัสผ่าน"><Input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="ว่างได้ถ้าเป็นบัญชีสังคัม" /></Field>
          <Field label="บทบาท">
            <Select value={form.role_code} onChange={(e) => setForm({ ...form, role_code: e.target.value })}>
              {roles.map((r) => <option key={r.code} value={r.code}>{r.name} ({r.code})</option>)}
            </Select>
          </Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setModal(false)}>ยกเลิก</Button>
          <Button onClick={create}>สร้าง</Button>
        </div>
      </Modal>
    </div>
  );
}