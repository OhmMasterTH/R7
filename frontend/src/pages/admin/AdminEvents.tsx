import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '@/api';
import { Card, Badge, Button, Field, Input, Select, Textarea, Modal, PageLoader, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { imageSrc, formatTHB, formatDate, formatTime } from '@/utils/format';
import type { MuseumEvent, EventRound, RoundTemplateSlot } from '@/types';

const emptyEvent = { type: 'exhibition', exhibition_kind: 'permanent', title: '', subtitle: '', description: '', category: '', image: '', price: '0', capacity: '300', venue: '', start_date: '', end_date: '' };

type RoundSlot = { start_time: string; end_time: string | null; label: string; price: string; capacity: string };

const emptySlot = (price: string | number = '0', capacity: string | number = '300'): RoundSlot => ({ start_time: '', end_time: '', label: '', price: String(price), capacity: String(capacity) });

const defaultTemplate: RoundTemplateSlot[] = [
  { label: 'รอบเช้า', start_time: '09:00', end_time: '10:00', price: 80, capacity: 300 },
  { label: 'รอบบ่าย', start_time: '13:00', end_time: '14:00', price: 80, capacity: 300 },
];

export default function AdminEvents() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ data: MuseumEvent[] }>({ queryKey: ['admin-events'], queryFn: () => adminApi.events() });
  const events = data?.data ?? [];

  const [form, setForm] = useState<Record<string, string>>({ ...emptyEvent });
  const [editId, setEditId] = useState<number | null>(null);
  const [modal, setModal] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  const [template, setTemplate] = useState<RoundSlot[]>(defaultTemplate.map((s) => ({ ...s, price: String(s.price), capacity: String(s.capacity) })));

  const [roundEvent, setRoundEvent] = useState<MuseumEvent | null>(null);
  const [roundDate, setRoundDate] = useState('');
  const [slots, setSlots] = useState<RoundSlot[]>([]);

  const [deleteTarget, setDeleteTarget] = useState<MuseumEvent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-events'] });

  const isPermanentForm = form.type === 'exhibition' && form.exhibition_kind === 'permanent';
  const isSpecialForm = form.type === 'exhibition' && form.exhibition_kind === 'special';

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteEvent(deleteTarget.id);
      invalidate();
      toast.success('ลบแล้ว');
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'ลบไม่สำเร็จ');
    } finally {
      setDeleting(false);
    }
  };

  const save = async () => {
    try {
      let image = form.image ?? '';
      if (imageFile) {
        setUploading(true);
        const up = await adminApi.uploadImage(imageFile);
        image = up?.data?.url ?? up?.url ?? '';
        if (!image) { toast.error('อัปโหลดรูปไม่สำเร็จ'); return; }
      }
      if (isSpecialForm) {
        if (!form.start_date || !form.end_date) { toast.error('นิทรรศการพิเศษต้องระบุวันเริ่มและวันปิด'); return; }
        if (form.end_date < form.start_date) { toast.error('วันปิดต้องไม่ก่อนวันเริ่ม'); return; }
      }
      const validSlots = template.filter((t) => t.start_time);
      if (isPermanentForm && validSlots.length === 0) { toast.error('ตั้งค่ารอบอย่างน้อย 1 รอบ (เช้า/บ่าย)'); return; }

      const payload: Record<string, unknown> = { ...form, image, price: Number(form.price) || 0, capacity: Number(form.capacity) || 0 };
      if (isPermanentForm) {
        payload.exhibition_kind = 'permanent';
        payload.round_template = validSlots.map((t) => ({ label: t.label, start_time: t.start_time, end_time: t.end_time || null, price: Number(t.price) || 0, capacity: Number(t.capacity) || 0 }));
        delete payload.start_date;
        delete payload.end_date;
      } else if (isSpecialForm) {
        payload.exhibition_kind = 'special';
        delete payload.round_template;
      }
      if (editId) await adminApi.updateEvent(editId, payload);
      else await adminApi.createEvent(payload);
      invalidate();
      setModal(false);
      setImageFile(null);
      setImagePreview('');
      toast.success('บันทึกแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setUploading(false);
    }
  };

  const saveRounds = async () => {
    if (!roundEvent) return;
    const valid = slots.filter((s) => s.start_time);
    if (!roundDate) { toast.error('เลือกวันที่ก่อน'); return; }
    if (!valid.length) { toast.error('เพิ่มเวลารอบอย่างน้อย 1 เวลา'); return; }
    try {
      for (const s of valid) {
        await adminApi.addRound(roundEvent.id, {
          date: roundDate,
          start_time: s.start_time,
          end_time: s.end_time || null,
          label: s.label || null,
          price: Number(s.price) || 0,
          capacity: Number(s.capacity) || 0,
        });
      }
      invalidate();
      toast.success(`เพิ่ม ${valid.length} รอบแล้ว`);
      setRoundDate('');
      setSlots([emptySlot(roundEvent.price, roundEvent.capacity)]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'เพิ่มรอบไม่สำเร็จ');
    }
  };

  const removeRound = async (rid: number) => {
    if (!confirm('ลบรอบนี้?')) return;
    try {
      await adminApi.deleteRound(rid);
      invalidate();
      toast.success('ลบรอบแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'ลบรอบไม่สำเร็จ');
    }
  };

  const groupedRounds = useMemo(() => {
    const map = new Map<string, EventRound[]>();
    for (const r of roundEvent?.rounds ?? []) {
      const arr = map.get(r.date) ?? [];
      arr.push(r);
      map.set(r.date, arr);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [roundEvent]);

  const openRounds = (ev: MuseumEvent) => {
    if (ev.type === 'exhibition' && ev.exhibition_kind === 'permanent') return;
    setRoundEvent(ev);
    setRoundDate('');
    setSlots([emptySlot(ev.price, ev.capacity)]);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-ink">นิทรรศการ / กิจกรรม</h1>
        <Button onClick={() => { setEditId(null); setForm({ ...emptyEvent }); setTemplate(defaultTemplate.map((s) => ({ ...s, price: String(s.price), capacity: String(s.capacity) }))); setImageFile(null); setImagePreview(''); setModal(true); }}>+ สร้างใหม่</Button>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : events.length === 0 ? (
        <EmptyState icon="🖼" title="ยังไม่มีกิจกรรม" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {events.map((ev) => {
            const isPermanent = ev.type === 'exhibition' && ev.exhibition_kind === 'permanent';
            return (
            <Card key={ev.id} className="overflow-hidden">
              {ev.image ? <img src={imageSrc(ev.image)} alt={ev.title} className="h-36 w-full object-cover" /> : <div className="h-36 w-full bg-mist" />}
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <Badge status={ev.status} />
                  <span className="text-xs text-gray-400">{ev.type === 'exhibition' ? (ev.exhibition_kind === 'special' ? 'นิทรรศการพิเศษ' : 'นิทรรศการถาวร') : ev.type === 'workshop' ? 'เวิร์กชอป' : 'กิจกรรม'}</span>
                </div>
                <h3 className="mt-1 font-bold text-ink">{ev.title}</h3>
                <p className="text-xs text-gray-400">
                  {ev.category} · ราคา {formatTHB(ev.price)} · ความจุ {ev.capacity}
                </p>
                {isPermanent ? (
                  <p className="mt-1 text-xs text-emerald-600">รอบอัตโนมัติเช้า/บ่าย ทุกวันทำการ (อังคาร–อาทิตย์)</p>
                ) : ev.type === 'exhibition' && ev.exhibition_kind === 'special' ? (
                  <p className="mt-1 text-xs text-gray-400">
                    จัดแสดง {ev.start_date ? formatDate(ev.start_date) : '?'} – {ev.end_date ? formatDate(ev.end_date) : '?'} · มีรอบ {ev.rounds?.length ?? 0} รอบ
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-gray-400">มีรอบ {ev.rounds?.length ?? 0} รอบ</p>
                )}
                <div className="mt-3 flex gap-2">
                  <Button variant="soft" onClick={() => { setEditId(ev.id); setForm({ type: ev.type, exhibition_kind: ev.exhibition_kind ?? 'permanent', title: ev.title ?? '', subtitle: ev.subtitle ?? '', description: ev.description ?? '', category: ev.category ?? '', image: ev.image ?? '', price: String(ev.price), capacity: String(ev.capacity), venue: ev.venue ?? '', start_date: ev.start_date ?? '', end_date: ev.end_date ?? '' }); setTemplate((ev.round_template ?? defaultTemplate).map((s) => ({ ...s, price: String(s.price), capacity: String(s.capacity) }))); setImageFile(null); setImagePreview(''); setModal(true); }}>แก้ไข</Button>
                  {!isPermanent && <Button variant="soft" onClick={() => openRounds(ev)}>+ รอบ</Button>}
                  <button className="btn-ghost ml-auto text-red-500" onClick={() => setDeleteTarget(ev)}>ลบ</button>
                </div>
              </div>
            </Card>
            );
          })}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'แก้ไขกิจกรรม' : 'สร้างกิจกรรมใหม่'} wide>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ประเภท">
            <Select value={form.type} onChange={(e) => { const v = e.target.value; setForm({ ...form, type: v, exhibition_kind: v === 'exhibition' ? (form.exhibition_kind ?? 'permanent') : form.exhibition_kind }); }}>
              <option value="exhibition">นิทรรศการ</option>
              <option value="workshop">เวิร์กชอป</option>
              <option value="event">กิจกรรม</option>
            </Select>
          </Field>
          {form.type === 'exhibition' && (
            <Field label="ประเภทนิทรรศการ">
              <Select value={form.exhibition_kind} onChange={(e) => setForm({ ...form, exhibition_kind: e.target.value })}>
                <option value="permanent">ถาวร (เปิดทุกวันทำการ)</option>
                <option value="special">พิเศษ (จำกัดช่วงเวลา)</option>
              </Select>
            </Field>
          )}
          <Field label="หมวดหมู่"><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="เช่น จิตรกรรม / ดนตรี" /></Field>
          <Field label="ชื่อ"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="คำโปรย"><Input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></Field>
          <Field label="ราคา (บาท)"><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
          <Field label="ความจุ"><Input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Field>
          <Field label="สถานที่"><Input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} /></Field>
          <Field label="รูปภาพ"><Input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0] ?? null; setImageFile(f); setImagePreview(f ? URL.createObjectURL(f) : ''); }} /></Field>
          <Field label="สถานะ"><Select value={form.status ?? 'draft'} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="draft">ฉบับร่าง</option><option value="published">เผยแพร่</option><option value="closed">ปิด</option></Select></Field>
        </div>

        {isSpecialForm && (
          <div className="mt-4 grid gap-4 rounded-2xl border border-gold-100 bg-mist/60 p-4 sm:grid-cols-2">
            <Field label="วันเริ่มจัดแสดง"><Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
            <Field label="วันปิดจัดแสดง"><Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></Field>
          </div>
        )}

        {isPermanentForm && (
          <div className="mt-4 rounded-2xl border border-gold-100 bg-mist/60 p-4">
            <div className="mb-1 flex items-center justify-between">
              <p className="font-ui text-xs font-bold uppercase tracking-widest text-gray-500">รอบเช้า/บ่าย (ระบบสร้างอัตโนมัติทุกวันทำการ)</p>
            </div>
            <p className="mb-3 text-xs text-gray-400">เปิดให้บริการ อังคาร – อาทิตย์ (ปิดวันจันทร์) ตั้งเวลารอบเพียงครั้งเดียว ระบบจะสร้างรอบให้อัตโนมัติล่วงหน้า 90 วัน</p>
            <div className="space-y-2">
              {template.map((s, i) => (
                <div key={i} className="grid grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-white p-3 sm:grid-cols-5">
                  <Field label="ชื่อรอบ"><Input value={s.label} onChange={(e) => setTemplate(template.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder={i === 0 ? 'รอบเช้า' : 'รอบบ่าย'} /></Field>
                  <Field label="เริ่ม"><Input type="time" value={s.start_time} onChange={(e) => setTemplate(template.map((x, j) => (j === i ? { ...x, start_time: e.target.value } : x)))} /></Field>
                  <Field label="จบ"><Input type="time" value={s.end_time ?? ''} onChange={(e) => setTemplate(template.map((x, j) => (j === i ? { ...x, end_time: e.target.value } : x)))} /></Field>
                  <Field label="ราคา"><Input type="number" value={s.price} onChange={(e) => setTemplate(template.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} /></Field>
                  <Field label="ความจุ"><Input type="number" value={s.capacity} onChange={(e) => setTemplate(template.map((x, j) => (j === i ? { ...x, capacity: e.target.value } : x)))} /></Field>
                </div>
              ))}
            </div>
          </div>
        )}
        {(imagePreview || form.image) && (
          <div className="mt-4">
            <img src={imagePreview || imageSrc(form.image)} alt="preview" className="h-40 w-full rounded-2xl border border-gold-100 object-cover" />
          </div>
        )}
        <div className="mt-4">
          <Field label="รายละเอียด"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" disabled={uploading} onClick={() => setModal(false)}>ยกเลิก</Button>
          <Button onClick={save} loading={uploading}>{uploading ? 'กำลังอัปโหลด…' : 'บันทึก'}</Button>
        </div>
      </Modal>

      <Modal open={!!roundEvent} onClose={() => setRoundEvent(null)} title={roundEvent ? `จัดการรอบ — ${roundEvent.title}` : ''} wide>
        {roundEvent && (
          <div className="space-y-5">
            <div>
              <h4 className="font-ui text-xs font-bold uppercase tracking-widest text-gray-400">เพิ่มวันที่และเวลารอบ</h4>
              <div className="mt-3 rounded-2xl border border-gold-100 bg-mist/60 p-4">
                <Field label="วันที่"><Input type="date" value={roundDate} onChange={(e) => setRoundDate(e.target.value)} /></Field>
                <div className="mt-3 space-y-2">
                  {slots.map((s, i) => (
                    <div key={i} className="rounded-xl border border-gray-200 bg-white p-3">
                      <div className="flex items-center justify-between">
                        <p className="font-ui text-xs font-semibold text-gray-500">เวลารอบ #{i + 1}</p>
                        {slots.length > 1 && (
                          <button type="button" onClick={() => setSlots(slots.filter((_, j) => j !== i))} className="text-xs text-red-500 hover:underline">ลบเวลานี้</button>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
                        <Field label="เริ่ม"><Input type="time" value={s.start_time} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, start_time: e.target.value } : x)))} /></Field>
                        <Field label="จบ"><Input type="time" value={s.end_time ?? ''} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, end_time: e.target.value } : x)))} /></Field>
                        <Field label="ชื่อรอบ"><Input value={s.label} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="เช่น รอบเช้า" /></Field>
                        <Field label="ราคา"><Input type="number" value={s.price} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} /></Field>
                        <Field label="ความจุ"><Input type="number" value={s.capacity} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, capacity: e.target.value } : x)))} /></Field>
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" className="w-full" onClick={() => setSlots([...slots, emptySlot(roundEvent.price, roundEvent.capacity)])}>+ เพิ่มเวลารอบอีก</Button>
                </div>
                <div className="mt-3 flex justify-end">
                  <Button onClick={saveRounds}>เพิ่มรอบ</Button>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-ui text-xs font-bold uppercase tracking-widest text-gray-400">รอบที่มีอยู่ ({groupedRounds.length} วัน)</h4>
              {groupedRounds.length === 0 ? (
                <p className="mt-2 text-sm text-gray-400">ยังไม่มีรอบ</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {groupedRounds.map(([date, list]) => (
                    <div key={date} className="rounded-2xl border border-gray-100 bg-white p-3">
                      <p className="font-ui text-xs font-bold uppercase tracking-wide text-primary-600">{formatDate(date)}</p>
                      <div className="mt-2 space-y-2">
                        {list.map((r) => {
                          const remaining = Math.max(0, r.capacity - r.booked);
                          return (
                            <div key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-mist/40 px-3 py-2">
                              <div>
                                <p className="text-sm font-semibold text-ink">{r.label ?? `${formatTime(r.start_time)} - ${formatTime(r.end_time)}`}</p>
                                <p className="text-xs text-gray-400">{formatTime(r.start_time)} - {formatTime(r.end_time)} · {formatTHB(r.price)} · ความจุ {r.capacity}</p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className={`text-xs font-semibold ${remaining === 0 ? 'text-red-500' : 'text-emerald-600'}`}>{remaining === 0 ? 'เต็ม' : `เหลือ ${remaining}`}</span>
                                <button type="button" onClick={() => removeRound(r.id)} className="text-xs text-red-500 hover:underline">ลบ</button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => { if (!deleting) setDeleteTarget(null); }} title="ลบนิทรรศการ">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-red-50 text-lg text-red-500">⚠</span>
          <div>
            <p className="font-semibold text-ink">{deleteTarget?.title}</p>
            <p className="mt-1 text-sm text-gray-500">
              ต้องการลบนิทรรศการนี้หรือไม่? การลบจะลบข้อมูลนิทรรศการและรอบการเข้าชมทั้งหมด{' '}
              {deleteTarget && (deleteTarget.rounds?.length ?? 0) > 0 && (
                <span className="font-semibold text-red-500">({deleteTarget.rounds?.length} รอบ)</span>
              )}
              {' '}การกระทำนี้ไม่สามารถย้อนกลับได้
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" disabled={deleting} onClick={() => setDeleteTarget(null)}>ยกเลิก</Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>ลบ</Button>
        </div>
      </Modal>
    </div>
  );
}
