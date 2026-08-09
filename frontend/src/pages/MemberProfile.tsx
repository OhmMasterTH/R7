import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { memberApi } from '@/api';
import { Card, Badge, Button, Field, Input, Textarea, PageLoader } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatDateTime } from '@/utils/format';
import type { Member } from '@/types';

export default function MemberProfile() {
  const [tab, setTab] = useState<'overview' | 'points' | 'info'>('overview');
  const { data, isLoading } = useQuery({ queryKey: ['profile'], queryFn: () => memberApi.profile() });
  const { data: ordersData } = useQuery({ queryKey: ['my-orders'], queryFn: () => memberApi.orders() });
  const profile: Member | undefined = data?.data;
  const orders = ordersData?.data ?? [];
  const queryClient = useQueryClient();
  const toast = useToast();

  const [form, setForm] = useState<{ first_name: string; last_name: string; phone: string; birth_date: string; address: string }>({
    first_name: profile?.first_name ?? '',
    last_name: profile?.last_name ?? '',
    phone: profile?.phone ?? profile?.user?.phone ?? '',
    birth_date: profile?.birth_date ?? '',
    address: profile?.address ?? '',
  });

  const updateMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => memberApi.updateProfile(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('บันทึกข้อมูลส่วนตัวเรียบร้อย');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ'),
  });

  useEffect(() => {
    if (profile) {
      setForm({
        first_name: profile.first_name ?? '',
        last_name: profile.last_name ?? '',
        phone: profile.phone ?? profile.user?.phone ?? '',
        birth_date: profile.birth_date ?? '',
        address: profile.address ?? '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  if (isLoading || !profile) return <div className="container-museam py-10"><PageLoader /></div>;

  const name = profile.user?.full_name || [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.user?.email || '';

  const saveProfile = () => {
    updateMutation.mutate({
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      phone: form.phone.trim(),
      birth_date: form.birth_date || undefined,
      address: form.address.trim(),
    });
  };

  return (
    <div className="container-museam max-w-5xl py-10">
      <h1 className="text-3xl font-extrabold text-ink">บัญชีสมาชิก</h1>
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <div className="md:col-span-1">
          <Card className="p-6 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary-100 text-3xl text-primary-600">
              {name.charAt(0)}
            </div>
            <h2 className="mt-3 text-lg font-bold text-ink">{name}</h2>
            <p className="text-sm text-gray-400">{profile.user?.email}</p>
            <p className="text-xs text-gray-400">{profile.member_no}</p>
            {profile.user?.phone && <p className="text-sm text-gray-400">{profile.user.phone}</p>}
            <div className="mt-4">
              <span className="badge bg-primary-100 text-primary-700">{profile.tier?.name ?? 'สมาชิก'}</span>
            </div>
            <div className="mt-4 rounded-default bg-mist p-4">
              <p className="text-xs text-gray-400">คะแนนสะสม</p>
              <p className="text-2xl font-extrabold text-primary-600">{profile.total_points ?? 0}</p>
              <p className="text-[10px] text-gray-400">100 คะแนน = 10 บาท</p>
              {profile.next_tier && (
                <p className="mt-1 text-[10px] text-gray-400">ระดับถัดไป: {profile.next_tier.name} ({profile.next_tier.min_points} คะแนน)</p>
              )}
            </div>
          </Card>
        </div>

        <div className="md:col-span-2">
          <div className="mb-4 flex flex-wrap gap-2">
            <button onClick={() => setTab('overview')} className={`btn ${tab === 'overview' ? 'btn-primary' : 'btn-outline'}`}>ภาพรวม</button>
            <button onClick={() => setTab('points')} className={`btn ${tab === 'points' ? 'btn-primary' : 'btn-outline'}`}>ประวัติคะแนน</button>
            <button onClick={() => setTab('info')} className={`btn ${tab === 'info' ? 'btn-primary' : 'btn-outline'}`}>ข้อมูลส่วนตัว</button>
            <Link to="/my-booking" className="btn btn-outline ml-auto">การจองของฉัน</Link>
            <Link to="/shop" className="btn btn-outline">ร้านค้า</Link>
          </div>

          {tab === 'overview' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Link to="/my-booking">
                <Card className="p-5 transition hover:shadow-lift">
                  <span className="text-2xl">🎟</span>
                  <p className="mt-2 font-bold text-ink">การจองของฉัน</p>
                  <p className="text-sm text-gray-400">ดูประวัติการจองและตั๋ว</p>
                </Card>
              </Link>
              <Link to="/my-orders">
                <Card className="p-5 transition hover:shadow-lift">
                  <span className="text-2xl">🛍</span>
                  <p className="mt-2 font-bold text-ink">คำสั่งซื้อของฉัน ({orders.length})</p>
                  <p className="text-sm text-gray-400">ติดตามสถานะคำสั่งซื้อสินค้า</p>
                </Card>
              </Link>
              <Card className="p-5">
                <span className="text-2xl">⭐</span>
                <p className="mt-2 font-bold text-ink">ระดับ {profile.tier?.name ?? 'สมาชิก'}</p>
                <p className="text-sm text-gray-400">
                  {profile.next_tier ? `ห่างจาก ${profile.next_tier.name} อีก ${Math.max(0, profile.next_tier.min_points - (profile.total_points ?? 0))} คะแนน` : 'ระดับสูงสุดแล้ว'}
                </p>
              </Card>
            </div>
          )}

          {tab === 'points' &&
            (profile.points_history?.length ? (
              <div className="space-y-2">
                {profile.points_history.map((p, i) => (
                  <Card key={i} className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-sm font-medium text-ink">{p.note || p.source}</p>
                      <p className="text-xs text-gray-400">{formatDateTime(p.created_at)}</p>
                    </div>
                    <span className={`font-bold ${Number(p.amount) >= 0 ? 'text-primary-600' : 'text-red-500'}`}>
                      {Number(p.amount) >= 0 ? '+' : ''}{p.amount}
                    </span>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-6 text-center text-gray-400">ยังไม่มีประวัติคะแนน — สะสมคะแนนได้จากการจองและซื้อสินค้า</Card>
            ))}

          {tab === 'info' && (
            <Card className="p-6">
              <h3 className="text-lg font-bold text-ink">ข้อมูลส่วนตัว</h3>
              <p className="mt-1 text-xs text-gray-400">กรอกข้อมูลส่วนตัวของท่านเพื่อให้การจองและการติดต่อเป็นไปอย่างสะดวก</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="ชื่อ">
                  <Input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} placeholder="ชื่อ" />
                </Field>
                <Field label="นามสกุล">
                  <Input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} placeholder="นามสกุล" />
                </Field>
                <Field label="อีเมล" hint="อีเมลใช้สำหรับเข้าสู่ระบบ ไม่สามารถแก้ไขได้">
                  <Input value={profile.user?.email ?? ''} disabled />
                </Field>
                <Field label="เบอร์โทรศัพท์">
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="08x-xxx-xxxx" />
                </Field>
                <Field label="วันเกิด">
                  <Input type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} />
                </Field>
              </div>
              <div className="mt-4">
                <Field label="ที่อยู่">
                  <Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="ที่อยู่สำหรับจัดส่งเอกสาร / สินค้า" />
                </Field>
              </div>
              <div className="mt-6 flex justify-end border-t border-gray-100 pt-4">
                <Button onClick={saveProfile} loading={updateMutation.isPending}>บันทึกข้อมูล</Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
