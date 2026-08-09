import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { useToast } from '@/components/toast';
import { getApiErrorMessage } from '@/api/client';
import { Button, Card, Field, Input } from '@/components/ui';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      toast.error('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }
    if (password.length < 6) {
      toast.error('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (password !== confirm) {
      toast.error('รหัสผ่านไม่ตรงกัน');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register({ full_name: fullName, email, password, phone: phone || undefined });
      setAuth(res.token, res.user, res.member?.id ?? null);
      toast.success('สมัครสมาชิกสำเร็จ ยินดีต้อนรับ!');
      navigate('/member', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-museam flex justify-center py-16">
      <Card className="w-full max-w-md p-8">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-ink">สมัครสมาชิก</h1>
          <p className="mt-1 text-sm text-gray-500">สมัครฟรี รับโบนัสคะแนน 50 คะแนนทันที</p>
        </div>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field label="ชื่อ-นามสกุล">
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="ชื่อ-นามสกุล" autoFocus />
          </Field>
          <Field label="อีเมล">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </Field>
          <Field label="เบอร์โทรศัพท์ (ไม่บังคับ)">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08x-xxx-xxxx" />
          </Field>
          <Field label="รหัสผ่าน">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="อย่างน้อย 6 ตัวอักษร" />
          </Field>
          <Field label="ยืนยันรหัสผ่าน">
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="พิมพ์รหัสผ่านอีกครั้ง" />
          </Field>
          <Button type="submit" className="w-full" loading={loading}>
            สมัครสมาชิก
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-500">
          มีบัญชีอยู่แล้ว?{' '}
          <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
            เข้าสู่ระบบ
          </Link>
        </p>
      </Card>
    </div>
  );
}