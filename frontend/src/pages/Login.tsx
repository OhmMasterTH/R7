import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { useToast } from '@/components/toast';
import { getApiErrorMessage, isAuthError } from '@/api/client';
import { Button, Card, Field, Input } from '@/components/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialEnabled, setSocialEnabled] = useState({ google: false, line: false });
  const setAuth = useAuthStore((s) => s.setAuth);
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    authApi
      .socialLinks()
      .then((r) =>
        setSocialEnabled({ google: Boolean(r.data?.google?.enabled), line: Boolean(r.data?.line?.enabled) })
      )
      .catch(() => {});
  }, []);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('กรุณากรอกอีเมลและรหัสผ่าน');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      setAuth(res.token, res.user, res.member?.id ?? null);
      toast.success(`ยินดีต้อนรับ ${res.user.full_name}`);
      navigate(res.user.role === 'member' ? from : '/admin', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Google Login แบบจริง — เปลี่ยนเส้นทางไปหน้า Google OAuth แล้วกลับมาที่ root (?code=...)
  const googleLogin = async () => {
    if (!socialEnabled.google) {
      toast.error('ยังไม่ได้ตั้งค่า Google Login (GOOGLE_CLIENT_ID)');
      return;
    }
    try {
      const { data } = await authApi.socialLinks();
      const state = `google:${crypto.randomUUID()}`;
      sessionStorage.setItem('oauth-state', state);
      const url = new URL(data.google.authorize_url);
      url.searchParams.set('state', state);
      url.searchParams.set('prompt', 'select_account');
      window.location.href = url.toString();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  // LINE Login แบบจริง — redirect ไป LINE OAuth แล้วกลับมาที่ root (?code=...)
  const lineLogin = async () => {
    if (!socialEnabled.line) {
      toast.error('ยังไม่ได้ตั้งค่า LINE Login (LINE_CHANNEL_ID)');
      return;
    }
    try {
      const { data } = await authApi.socialLinks();
      const state = `line:${crypto.randomUUID()}`;
      sessionStorage.setItem('oauth-state', state);
      const url = new URL(data.line.authorize_url);
      url.searchParams.set('state', state);
      window.location.href = url.toString();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const socialLogin = async (provider: string) => {
    // Facebook ยังเป็น demo (ไม่มี App ID) — LINE/Google ใช้ OAuth จริงผ่านปุ่มด้านบน
    const payload: { provider: string; access_token: string; name: string; email?: string; id?: string } = {
      provider,
      access_token: `demo-token-${provider}-${Date.now()}`,
      name: `ผู้ใช้${provider}`,
    };
    payload.email = email || `${provider.toLowerCase()}-user@example.com`;
    try {
      const res = await authApi.social(payload);
      setAuth(res.token, res.user, res.member?.id ?? null);
      toast.success('เข้าสู่ระบบสำเร็จ');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="container-museam flex justify-center py-16">
      <Card className="w-full max-w-md p-8">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-ink">เข้าสู่ระบบ</h1>
          <p className="mt-1 text-sm text-gray-500">ยินดีต้อนรับกลับสู่พิพิธภัณฑ์</p>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2">
          <button type="button" onClick={() => void googleLogin()} title="เข้าสู่ระบบด้วย Google" className="btn-ghost border border-gray-200">G</button>
          <button type="button" onClick={() => socialLogin('facebook')} className="btn-ghost border border-gray-200">f</button>
          <button type="button" onClick={() => void lineLogin()} title="เข้าสู่ระบบด้วย LINE" className="btn-ghost border border-gray-200">LINE</button>
        </div>
        <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
          <span className="h-px flex-1 bg-gray-100" /> หรือเข้าสู่ระบบด้วยอีเมล <span className="h-px flex-1 bg-gray-100" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="อีเมล">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoFocus />
          </Field>
          <Field label="รหัสผ่าน">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </Field>
          <Button type="submit" className="w-full" loading={loading}>
            เข้าสู่ระบบ
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          ยังไม่มีบัญชี?{' '}
          <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-700">
            สมัครสมาชิก
          </Link>
        </p>

        <div className="mt-4 rounded-2xl border border-dashed border-gold-300 bg-amber-50/60 p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-primary-700">บัญชีทดสอบ (กดเพื่อเติม)</p>
          <div className="space-y-1.5">
            {[
              { role: 'Admin', email: 'admin@example.com', pass: 'Admin1234', icon: '🛠' },
              { role: 'Super Admin', email: 'admin@museam.local', pass: 'Admin1234', icon: '⭐' },
              { role: 'สมาชิก', email: 'member@example.com', pass: 'Member1234', icon: '👤' },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-default bg-white px-3 py-2 text-left text-xs shadow-sm transition hover:bg-primary-50"
              >
                <span className="flex items-center gap-2">
                  <span>{acc.icon}</span>
                  <span className="font-semibold text-ink">{acc.role}</span>
                </span>
                <span className="text-gray-500">
                  {acc.email} <span className="text-gray-300">/</span> {acc.pass}
                </span>
              </button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}