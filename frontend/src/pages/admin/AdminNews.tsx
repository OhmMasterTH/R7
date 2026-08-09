import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, Badge, Button, Field, Input, Textarea, Modal, PageLoader, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatDateTime, imageSrc } from '@/utils/format';
import type { NewsItem } from '@/types';

export default function AdminNews() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ data: NewsItem[] }>({ queryKey: ['admin-news'], queryFn: () => adminApi.news() });
  const news = data?.data ?? [];

  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string>>({ title: '', summary: '', content: '', image: '', status: 'published' });

  const save = async () => {
    try {
      const payload = { title: form.title, summary: form.summary, content: form.content, image: form.image || null, status: form.status };
      if (editId) await adminApi.updateNews(editId, payload);
      else await adminApi.createNews(payload);
      qc.invalidateQueries({ queryKey: ['admin-news'] });
      setModal(false);
      toast.success('บันทึกแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-ink">ข่าวประชาสัมพันธ์</h1>
        <Button onClick={() => { setEditId(null); setForm({ title: '', summary: '', content: '', image: '', status: 'published' }); setModal(true); }}>+ เขียนข่าว</Button>
      </div>
      {isLoading ? (
        <PageLoader />
      ) : news.length === 0 ? (
        <EmptyState icon="📰" title="ยังไม่มีข่าว" />
      ) : (
        <div className="space-y-3">
          {news.map((n) => (
            <Card key={n.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {n.image ? <img src={imageSrc(n.image)} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="h-12 w-12 rounded-lg bg-mist" />}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{n.title}</p>
                  <p className="text-xs text-gray-400">{n.summary}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={n.status} />
                <span className="text-xs text-gray-400">{formatDateTime(n.published_at)}</span>
                <Button variant="soft" onClick={() => { setEditId(n.id); setForm({ title: n.title ?? '', summary: n.summary ?? '', content: n.content ?? '', image: n.image ?? '', status: n.status }); setModal(true); }}>แก้ไข</Button>
                <button className="btn-ghost text-red-500" onClick={async () => {
                  if (confirm('ลบข่าวนี้?')) { await adminApi.deleteNews(n.id); qc.invalidateQueries({ queryKey: ['admin-news'] }); toast.success('ลบแล้ว'); }
                }}>ลบ</button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'แก้ไขข่าว' : 'เขียนข่าวใหม่'} wide>
        <div className="space-y-3">
          <Field label="หัวข้อข่าว"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="สรุปย่อ"><Input value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
          <Field label="รูป (URL หรือชื่อไฟล์)"><Input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} /></Field>
          <Field label="เนื้อหา"><Textarea rows={8} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Field>
          <Field label="สถานะ">
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="published">เผยแพร่</option><option value="draft">ฉบับร่าง</option>
            </select>
          </Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setModal(false)}>ยกเลิก</Button>
          <Button onClick={save}>บันทึก</Button>
        </div>
      </Modal>
    </div>
  );
}