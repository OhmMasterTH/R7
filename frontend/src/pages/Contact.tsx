import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/api';
import { PageHeader } from '@/components/PageHeader';
import { Card, Button, Field, Input, Textarea } from '@/components/ui';
import { useToast } from '@/components/toast';

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const toast = useToast();

  const { data } = useQuery({ queryKey: ['profile'], queryFn: () => settingsApi.profile() });
  const p = data?.data;
  const oh = (p?.opening_hours ?? {}) as { mon_fri?: string; sat_sun?: string; closed?: string[] };
  const mapEmbed = String(p?.map_embed ?? '');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) {
      toast.error('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }
    setSent(true);
    toast.success('ส่งข้อความเรียบร้อย เราจะติดต่อกลับโดยเร็วที่สุด');
  };

  return (
    <div>
      <PageHeader title="ติดต่อเรา" subtitle={`พบเราได้ที่ ${String(p?.address ?? '')} หรือส่งข้อความถึงทีมงาน`} />
      <div className="container-museam grid gap-8 py-10 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="mb-4 font-bold text-ink">ข้อมูลติดต่อ</h2>
          <dl className="space-y-3 text-sm text-gray-600">
            <div><dt className="font-semibold text-gray-700">ที่อยู่</dt><dd>{String(p?.address ?? '')}</dd></div>
            <div><dt className="font-semibold text-gray-700">โทรศัพท์</dt><dd>{String(p?.phone ?? '')}</dd></div>
            <div><dt className="font-semibold text-gray-700">อีเมล</dt><dd>{String(p?.email ?? '')}</dd></div>
            <div><dt className="font-semibold text-gray-700">เวลาเปิดทำการ</dt>
              <dd>
                {oh.mon_fri ? <>จันทร์ - ศุกร์ {oh.mon_fri}</> : 'จันทร์ - ศุกร์ ปิด'}
                <br />
                {oh.sat_sun ? <>เสาร์ - อาทิตย์ {oh.sat_sun}</> : 'เสาร์ - อาทิตย์ ปิด'}
                {oh.closed?.length ? <><br />ปิด: {oh.closed.join(', ')}</> : null}
              </dd>
            </div>
          </dl>
          <div className="mt-6 aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-primary-100 to-primary-200">
            {mapEmbed ? (
              mapEmbed.startsWith('http') ? (
                <iframe title="แผนที่" src={mapEmbed} className="h-full w-full border-0" loading="lazy" />
              ) : (
                <iframe title="แผนที่" srcDoc={mapEmbed} className="h-full w-full border-0" loading="lazy" />
              )
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">แผนที่</div>
            )}
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 font-bold text-ink">ส่งข้อความถึงเรา</h2>
          {sent ? (
            <div className="flex flex-col items-center py-10 text-center">
              <span className="text-5xl">✅</span>
              <p className="mt-3 font-semibold text-ink">ได้รับข้อความแล้ว</p>
              <button className="btn-outline mt-4" onClick={() => setSent(false)}>ส่งข้อความใหม่</button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Field label="ชื่อ">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อของคุณ" />
              </Field>
              <Field label="อีเมล">
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
              </Field>
              <Field label="ข้อความ">
                <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="พิมพ์ข้อความ…" />
              </Field>
              <Button type="submit" className="w-full">ส่งข้อความ</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}