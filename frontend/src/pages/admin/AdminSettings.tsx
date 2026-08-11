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
  { key: 'contact.map_embed', label: 'Google Map Embed (URL/iframe)', type: 'text' },
];

const SOCIAL_FIELDS = [
  { key: 'social.links.facebook', label: 'Facebook (URL)', placeholder: 'https://facebook.com/...' },
  { key: 'social.links.instagram', label: 'Instagram (URL)', placeholder: 'https://instagram.com/...' },
  { key: 'social.links.line', label: 'LINE (URL/ID)', placeholder: 'https://line.me/...' },
  { key: 'social.links.tiktok', label: 'TikTok (URL)', placeholder: 'https://tiktok.com/@...' },
  { key: 'social.links.youtube', label: 'YouTube (URL)', placeholder: 'https://youtube.com/@...' },
  { key: 'social.links.x', label: 'X / Twitter (URL)', placeholder: 'https://x.com/...' },
];

const LOGIN_FIELDS = [
  { label: 'Google Client ID', id: 'social.google_client_id', secret: 'social.google_client_secret', placeholderId: 'xxxx.apps.googleusercontent.com', placeholderSecret: 'GOCSPX-xxxx' },
  { label: 'Facebook App ID', id: 'social.facebook_app_id', secret: 'social.facebook_app_secret', placeholderId: 'xxxxxxxxxxxxxxx', placeholderSecret: 'xxxxxxxxxxxxxxxx' },
  { label: 'LINE Channel ID', id: 'social.line_channel_id', secret: 'social.line_channel_secret', placeholderId: '1234567890', placeholderSecret: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
];

function CheckBox({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input id={id} type="checkbox" className="h-4 w-4 accent-primary" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <label htmlFor={id} className="text-sm text-ink">{label}</label>
    </div>
  );
}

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

  const set = (key: string, value: string) => setForm((p) => ({ ...p, [key]: value }));
  const grid2 = 'grid gap-4 sm:grid-cols-2';
  const btnRow = <div className="mt-5 flex justify-end"><Button onClick={save}>บันทึก</Button></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-ink">การตั้งค่าระบบ</h1>

      <Card className="p-6">
        <h2 className="mb-4 font-bold text-ink">ข้อมูลพิพิธภัณฑ์</h2>
        <div className={grid2}>
          {MUSEUM_FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              {f.type === 'textarea' ? (
                <Textarea value={form[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />
              ) : (
                <Input value={form[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />
              )}
            </Field>
          ))}
        </div>
        <h3 className="mb-2 mt-5 font-semibold text-ink">เวลาเปิดทำการ</h3>
        <div className={grid2}>
          <Field label="จันทร์ – ศุกร์" hint="เช่น 09:00-17:00 (เว้นว่าง = ปิด)">
            <Input value={form['museum.open_mon_fri'] ?? ''} onChange={(e) => set('museum.open_mon_fri', e.target.value)} />
          </Field>
          <Field label="เสาร์ – อาทิตย์" hint="เช่น 09:00-18:00 (เว้นว่าง = ปิด)">
            <Input value={form['museum.open_sat_sun'] ?? ''} onChange={(e) => set('museum.open_sat_sun', e.target.value)} />
          </Field>
          <Field label="วันที่ปิดประจำ (คั่นด้วย ,)" hint="เช่น จันทร์, วันหยุดนักขัตฤกษ์">
            <Input value={form['museum.closed_days'] ?? ''} onChange={(e) => set('museum.closed_days', e.target.value)} />
          </Field>
        </div>
        {btnRow}
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-bold text-ink">ช่องทางโซเชียลมีเดีย</h2>
        <div className={grid2}>
          {SOCIAL_FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              <Input value={form[f.key] ?? ''} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
            </Field>
          ))}
        </div>
        {btnRow}
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-bold text-ink">ชำระเงิน (โอน / PromptPay)</h2>
        <div className={grid2}>
          <Field label="PromptPay ID (เบอร์โทร / เลขบัตรประชาชน)">
            <Input value={form['payment.promptpay_id'] ?? ''} placeholder="08x-xxx-xxxx" onChange={(e) => set('payment.promptpay_id', e.target.value)} />
          </Field>
          <Field label="ธนาคาร">
            <Input value={form['payment.bank_name'] ?? ''} onChange={(e) => set('payment.bank_name', e.target.value)} />
          </Field>
          <Field label="เลขที่บัญชี">
            <Input value={form['payment.bank_account'] ?? ''} onChange={(e) => set('payment.bank_account', e.target.value)} />
          </Field>
          <Field label="ชื่อบัญชี">
            <Input value={form['payment.bank_holder'] ?? ''} onChange={(e) => set('payment.bank_holder', e.target.value)} />
          </Field>
        </div>
        {btnRow}
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-bold text-ink">SMS</h2>
        <div className={grid2}>
          <Field label="Provider" hint="console = log เฉยๆ (ยังไม่ส่งจริง)">
            <Select value={form['sms.provider'] ?? 'console'} onChange={(e) => set('sms.provider', e.target.value)}>
              <option value="console">console</option>
            </Select>
          </Field>
          <Field label="ผู้ส่ง (From)">
            <Input value={form['sms.from'] ?? ''} placeholder="MUSEUM" onChange={(e) => set('sms.from', e.target.value)} />
          </Field>
          <Field label="API Key">
            <Input type="password" value={form['sms.api_key'] ?? ''} placeholder="เว้นไว้คงรหัสเดิม" onChange={(e) => set('sms.api_key', e.target.value)} />
          </Field>
        </div>
        {btnRow}
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 font-bold text-ink">Social Login (ล็อกอินด้วยบัญชีโซเชียล)</h2>
        <div className="space-y-5">
          {LOGIN_FIELDS.map((l) => {
            const ready = Boolean(form[l.id]);
            return (
              <div key={l.id} className="rounded-lg border border-stone-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="font-semibold text-ink">{l.label}</p>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${ready ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {ready ? 'พร้อมใช้งาน' : 'ยังไม่ได้ตั้งค่า'}
                  </span>
                </div>
                <div className={grid2}>
                  <Field label="Client ID / App ID / Channel ID">
                    <Input value={form[l.id] ?? ''} placeholder={l.placeholderId} onChange={(e) => set(l.id, e.target.value)} />
                  </Field>
                  <Field label="Client Secret / App Secret / Channel Secret">
                    <Input type="password" value={form[l.secret] ?? ''} placeholder={l.placeholderSecret} onChange={(e) => set(l.secret, e.target.value)} />
                  </Field>
                </div>
                {l.id === 'social.google_client_id' && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                    <p><b>Redirect URI</b> (ต้องเป็น URI ที่จดทะเบียนในไฟล์ credentials ของ Google):</p>
                    <code className="block break-all text-ink">{window.location.origin}/</code>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {btnRow}
      </Card>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-ink">อีเมลเซิร์ฟเวอร์ (SMTP)</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${form['smtp.enabled'] === 'true' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {form['smtp.enabled'] === 'true' ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
          </span>
        </div>
        <div className={grid2}>
          <div className="sm:col-span-2">
            <CheckBox id="smtp-enabled" label="เปิดใช้งานการส่งอีเมลจริง (ถ้าปิด ระบบจะ log อีเมลที่ console อย่างเดียว)" checked={form['smtp.enabled'] === 'true'} onChange={(v) => set('smtp.enabled', String(v))} />
          </div>
          <Field label="SMTP Host">
            <Input value={form['smtp.host'] ?? ''} placeholder="mail.ids.co.th" onChange={(e) => set('smtp.host', e.target.value)} />
          </Field>
          <Field label="SMTP Port">
            <Input type="number" value={form['smtp.port'] ?? ''} placeholder="587" onChange={(e) => set('smtp.port', e.target.value)} />
          </Field>
          <Field label="Username">
            <Input value={form['smtp.user'] ?? ''} placeholder="noreply@your-domain.com" onChange={(e) => set('smtp.user', e.target.value)} />
          </Field>
          <Field label="Password">
            <Input type="password" value={form['smtp.pass'] ?? ''} placeholder="เว้นไว้คงรหัสเดิม" onChange={(e) => set('smtp.pass', e.target.value)} />
          </Field>
          <Field label="ผู้ส่ง (From)">
            <Input value={form['smtp.from'] ?? ''} placeholder="Museum <no-reply@museum.local>" onChange={(e) => set('smtp.from', e.target.value)} />
          </Field>
          <div className="pt-6">
            <CheckBox id="smtp-insecure" label="ยอมรับ SSL ที่ไม่ถูกต้อง (ทดสอบเท่านั้น)" checked={form['smtp.insecure'] === 'true'} onChange={(v) => set('smtp.insecure', String(v))} />
          </div>
        </div>
        {btnRow}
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
        <p className="mt-3 text-xs text-gray-400">ทดสอบอีเมลจะส่งผ่านการตั้งค่า SMTP ด้านบน (ปิด SMTP = แค่ log ที่ console)</p>
      </Card>
    </div>
  );
}
