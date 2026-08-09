import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '@/api';
import { PageHeader } from '@/components/PageHeader';
import { Card } from '@/components/ui';

const tiers = [
  { code: 'silver', name: 'Silver', color: '#9CA3AF', perks: ['บัตรสมาชิก', 'คะแนนสะสม', 'ข่าวสารพิเศษ'] },
  { code: 'gold', name: 'Gold', color: '#F59E0B', perks: ['ส่วนลดค่าเข้าชม 5%', 'ส่วนลดสินค้า', 'การจองสิทธิ์ก่อน'] },
  { code: 'platinum', name: 'Platinum', color: '#94A3B8', perks: ['ส่วนลด 10%', 'บัตรเข้าชมฟรี 2 ครั้ง/ปี', 'เชิญงานพิเศษ'] },
  { code: 'vip', name: 'VIP', color: '#3CB371', perks: ['ส่วนลด 15%', 'ทัวร์นำชมพิเศษ', 'คอนเซียร์จอง'] },
];

export default function Membership() {
  const { data } = useQuery({ queryKey: ['tiers'], queryFn: () => settingsApi.tiers() });

  return (
    <div>
      <PageHeader title="สมาชิกและสิทธิพิเศษ" subtitle="สมัครฟรี สะสมคะแนนทุกครั้งที่มาเยือน รับสิทธิพิเศษที่คุ้มค่าตลอดทั้งปี" />
      <div className="container-museam py-12">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {(data?.data ?? tiers).map((t: { code: string; name: string; color: string; min_points?: number; discount_percent?: number }) => (
            <Card key={t.code} className="flex flex-col p-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white" style={{ background: t.color }}>
                {t.name.charAt(0)}
              </span>
              <h3 className="mt-3 text-lg font-bold" style={{ color: t.color }}>{t.name}</h3>
              <p className="mt-1 text-sm text-gray-400">เริ่มต้นที่ {t.min_points ?? 0} คะแนน</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-gray-600">
                <li>✓ ส่วนลดค่าเข้าชม {t.discount_percent ?? 0}%</li>
                <li>✓ คะแนนสะสม 1 บาท : 1 คะแนน</li>
                <li>✓ จองสิทธิ์ก่อนใคร</li>
              </ul>
              <Link to="/register" className="btn-outline mt-5 w-full">สมัครตอนนี้</Link>
            </Card>
          ))}
        </div>

        <Card className="mt-12 flex flex-col items-center justify-between gap-6 bg-primary-50 p-8 lg:flex-row lg:p-10">
          <div>
            <h2 className="text-2xl font-bold text-ink">พร้อมเริ่มต้นเป็นสมาชิกแล้วหรือยัง?</h2>
            <p className="mt-2 text-gray-600">สมัครสมาชิกฟรีเพียงไม่กี่ขั้นตอน แล้วสะสมคะแนนได้ทันที</p>
          </div>
          <div className="flex gap-3">
            <Link to="/register" className="btn-primary">สมัครสมาชิก</Link>
            <Link to="/login" className="btn-outline">เข้าสู่ระบบ</Link>
          </div>
        </Card>
      </div>
    </div>
  );
}