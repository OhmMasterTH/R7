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
          <button type="button" onClick={() => void googleLogin()} title="เข้าสู่ระบบด้วย Google" className="btn-ghost flex items-center justify-center gap-2 border border-gray-200">
            <GoogleIcon className="h-4 w-4" />
            <span className="font-semibold text-gray-600">Google</span>
          </button>
          <button type="button" onClick={() => socialLogin('facebook')} title="เข้าสู่ระบบด้วย Facebook" className="btn-ghost flex items-center justify-center gap-2 border border-gray-200">
            <FacebookIcon className="h-4 w-4" />
            <span className="font-semibold text-gray-600">Facebook</span>
          </button>
          <button type="button" onClick={() => void lineLogin()} title="เข้าสู่ระบบด้วย LINE" className="btn-ghost flex items-center justify-center gap-2 border border-gray-200">
            <LineIcon className="h-4 w-4" />
            <span className="font-semibold text-gray-600">LINE</span>
          </button>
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

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#1877F2" d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.235 2.686.235v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.265h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
    </svg>
  );
}

function LineIcon({ className }: { className?: string }) {
  return (
    <svg role="img" viewBox="0 0 24 24" className={className} aria-hidden="true">
      <title>LINE</title>
      <path fill="#06C755" d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
    </svg>
  );
}