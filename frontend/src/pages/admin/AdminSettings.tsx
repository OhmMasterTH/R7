import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, Button, Field, Input, Textarea, Select, PageLoader } from '@/components/ui';
import { useToast } from '@/components/toast';

const MUSEUM_FIELDS = [
  { key: 'museum.name', label: 'ชื่อพิพิธภัณฑ์', type: 'text' },
  { key: 'museum.tagline', label: 'คำขวัญ / สโลแกน', type: 'text' },
  { key: 'museum.logo', label: 'โลโก้ (URL)', type: 'text' },
  { key: 'museum.banner', label: 'ภาพแบนเนอร์ (URL)', type: 'text' },
  { key: 'museum.description', label: 'คำอธิบาย', type: 'textarea' },
  { key: 'museum.address', label: 'ที่อยู่', type: 'textarea' },
  { key: 'museum.phone', label: 'เบอร์โทร', type: 'text' },
  { key: 'museum.email', label: 'อีเมล', type: 'text' },
];

export default function AdminSettings() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ data: Record<string, Record<string, string>> }>({ queryKey: ['admin-settings'], queryFn: () => adminApi.settings() });
  const [form, setForm] = useState<Record<string, string>>({});
  const initialized = useRef(false);

  useEffect(() => {
    if (data?.data && !initialized.current) {
      const f: Record<string, string> = {};
      for (const group of Object.values(data.data)) Object.assign(f, group);
      setForm(f);
      initialized.current = true;
    }
  }, [data]);

  const [ntChannel, setNtChannel] = useState<'email' | 'sms'>('email');
  const [ntTo, setNtTo] = useState('');

  if (isLoading || !data) return <PageLoader />;

  const save = async () => {
    try {
      await adminApi.updateSettings(form);
      initialized.current = false;
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
      toast.success('บันทึกการตั้งค่าแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ');
    }
  };

  const sendTest = async () => {
    if (!ntTo) { toast.error('ระบุผู้รับก่อน'); return; }
    try {
      await adminApi.testNotification(ntChannel, ntTo);
      toast.success('ส่งข้อความทดสอบแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'ส่งไม่สำเร็จ');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-ink">การตั้งค่าระบบ</h1>

      <Card className="p-6">
        <h2 className="mb-4 font-bold text-ink">ข้อมูลพิพิธภัณฑ์</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {MUSEUM_FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.type === 'textarea' ? (
                <Textarea value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              ) : (
                <Input value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              )}
            </Field>
          ))}
        </div>
        <div className="mt-5 flex justify-end"><Button onClick={save}>บันทึก</Button></div>
      </Card>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-ink">Google Login</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${form['social.google_client_id'] && form['social.google_client_secret'] ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {form['social.google_client_id'] && form['social.google_client_secret'] ? 'พร้อมใช้งาน' : 'ยังไม่ได้ตั้งค่า'}
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Client ID">
            <Input value={form['social.google_client_id'] ?? ''} placeholder="xxxx.apps.googleusercontent.com" onChange={(e) => setForm({ ...form, ['social.google_client_id']: e.target.value })} />
          </Field>
          <Field label="Client Secret">
            <Input type="password" value={form['social.google_client_secret'] ?? ''} placeholder="GOCSPX-xxxx" onChange={(e) => setForm({ ...form, ['social.google_client_secret']: e.target.value })} />
          </Field>
        </div>
        <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
          <p><b>Redirect URI</b> (ต้องใส่ใน Google Console ห้ามต่างจากนี้):</p>
          <code className="block break-all text-ink">{window.location.origin}/auth/callback</code>
        </div>
        <div className="mt-2">
          <details className="text-sm text-gray-600">
            <summary className="cursor-pointer font-medium text-ink">วิธีขอ Client ID / Client Secret (คลิก)</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>ไปที่ <a className="text-primary underline" href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer">Google Cloud Console → Credentials</a> (ต้อง signed in)</li>
              <li>สร้างโปรเจกต์ (ถ้ายังไม่มี) → กด <b>Create credentials → OAuth client ID</b></li>
              <li>Application type เลือก <b>Web application</b></li>
              <li>ช่อง <b>Authorized redirect URIs</b> ใส่ค่า Redirect URI ด้านบน (<code className="text-ink">{window.location.origin}/auth/callback</code>) แล้วกด Create</li>
              <li>copy <b>Client ID</b> และ <b>Client Secret</b> มาใส่ช่องบนของหน้านี้ แล้วกดบันทึก</li>
              <li>อาจต้องรอ 5–10 นาที หลังสร้าง credentials ถึงจะใช้งานได้</li>
            </ol>
          </details>
        </div>
        <div className="mt-5 flex justify-end"><Button onClick={save}>บันทึก</Button></div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-bold text-ink">ทดสอบการแจ้งเตือน</h2>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="ช่องทาง">
            <Select value={ntChannel} onChange={(e) => setNtChannel(e.target.value as 'email' | 'sms')}>
              <option value="email">อีเมล</option><option value="sms">SMS</option>
            </Select>
          </Field>
          <Field label="ผู้รับ"><Input value={ntTo} onChange={(e) => setNtTo(e.target.value)} placeholder="อีเมล หรือ เบอร์โทร" /></Field>
          <Button onClick={sendTest}>ส่งทดสอบ</Button>
        </div>
      </Card>
    </div>
  );
}