import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, shopApi } from '@/api';
import { Card, Badge, Button, Field, Input, Select, Textarea, Modal, PageLoader, EmptyState } from '@/components/ui';
import { useToast } from '@/components/toast';
import { imageSrc, formatTHB } from '@/utils/format';
import type { Product, Category } from '@/types';

export default function AdminProducts() {
  const toast = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ data: Product[] }>({ queryKey: ['admin-products'], queryFn: () => adminApi.products() });
  const { data: catsData } = useQuery({ queryKey: ['shop-categories'], queryFn: () => shopApi.categories() });
  const products = data?.data ?? [];
  const categories: Category[] = catsData?.data ?? [];

  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, string>>({
    name: '', description: '', category_id: '', price: '0', compare_price: '', stock: '100', status: 'active', is_featured: '0',
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin-products'] });

  const save = async () => {
    try {
      const payload = {
        name: form.name, description: form.description,
        category_id: form.category_id ? Number(form.category_id) : null,
        price: Number(form.price) || 0,
        compare_price: form.compare_price ? Number(form.compare_price) : null,
        stock: Number(form.stock) || 0,
        status: form.status,
        is_featured: Number(form.is_featured),
      };
      if (editId) await adminApi.updateProduct(editId, payload);
      else await adminApi.createProduct(payload);
      invalidate();
      setModal(false);
      toast.success('บันทึกแล้ว');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'บันทึกไม่สำเร็จ');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-ink">สินค้าในร้าน</h1>
        <Button onClick={() => { setEditId(null); setForm({ name: '', description: '', category_id: '', price: '0', compare_price: '', stock: '100', status: 'active', is_featured: '0' }); setModal(true); }}>+ เพิ่มสินค้า</Button>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : products.length === 0 ? (
        <EmptyState icon="🛍" title="ยังไม่มีสินค้า" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <Card key={p.id} className="overflow-hidden">
              {p.image ? <img src={imageSrc(p.image)} alt={p.name} className="h-36 w-full object-cover" /> : <div className="h-36 w-full bg-mist" />}
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <Badge status={p.status} />
                  <span className="text-xs text-gray-400">{p.category_name ?? '-'}</span>
                </div>
                <h3 className="mt-1 font-bold text-ink">{p.name}</h3>
                <p className="text-sm"><span className="font-bold text-primary-600">{formatTHB(p.price)}</span> <span className="text-xs text-gray-400">· สต็อก {p.stock}</span></p>
                <div className="mt-2 flex gap-2">
                  <Button variant="soft" onClick={() => {
                    setEditId(p.id);
                    setForm({ name: p.name ?? '', description: p.description ?? '', category_id: p.category_id ? String(p.category_id) : '', price: String(p.price), compare_price: p.compare_price ? String(p.compare_price) : '', stock: String(p.stock), status: p.status, is_featured: String(p.is_featured) });
                    setModal(true);
                  }}>แก้ไข</Button>
                  <button className="btn-ghost ml-auto text-red-500" onClick={async () => {
                    if (confirm('ลบสินค้า?')) {
                      await adminApi.deleteProduct(p.id);
                      invalidate();
                      toast.success('ลบแล้ว');
                    }
                  }}>ลบ</button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editId ? 'แก้ไขสินค้า' : 'เพิ่มสินค้า'} wide>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ชื่อสินค้า"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="หมวดหมู่">
            <Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">ไม่มีหมวด</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="ราคา (บาท)"><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
          <Field label="ราคาเดิม (option)"><Input type="number" value={form.compare_price} onChange={(e) => setForm({ ...form, compare_price: e.target.value })} /></Field>
          <Field label="สต็อก"><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></Field>
          <Field label="สถานะ">
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">เปิดขาย</option><option value="inactive">ปิดขาย</option>
            </Select>
          </Field>
        </div>
        <div className="mt-4">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-primary-500" checked={form.is_featured === '1'} onChange={(e) => setForm({ ...form, is_featured: e.target.checked ? '1' : '0' })} />
            <span className="text-sm text-ink">สินค้าแนะนำ</span>
          </label>
        </div>
        <div className="mt-4"><Field label="รายละเอียด"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setModal(false)}>ยกเลิก</Button>
          <Button onClick={save}>บันทึก</Button>
        </div>
      </Modal>
    </div>
  );
}