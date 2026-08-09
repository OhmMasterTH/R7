import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '@/api';
import { useAuthStore } from '@/stores/auth';
import { useToast } from '@/components/toast';
import { getApiErrorMessage } from '@/api/client';
import { PageLoader } from '@/components/ui';

export default function GoogleCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const toast = useToast();
  const [error, setError] = useState('');

  useEffect(() => {
    const code = params.get('code');
    const state = params.get('state');
    const saved = sessionStorage.getItem('oauth-state');
    sessionStorage.removeItem('oauth-state');
    if (!code) {
      setError('ไม่ได้รับรหัสยืนยันจาก Google');
      return;
    }
    if (saved && state !== saved) {
      setError('คำขอไม่ถูกต้อง (state ไม่ตรงกัน)');
      return;
    }
    (async () => {
      try {
        const res = await authApi.googleLogin(code);
        setAuth(res.token, res.user, res.member?.id ?? null);
        toast.success(`ยินดีต้อนรับ ${res.user.full_name}`);
        navigate(res.user.role === 'member' ? '/' : '/admin', { replace: true });
      } catch (err) {
        setError(getApiErrorMessage(err));
      }
    })();
  }, [params, navigate, setAuth, toast]);

  return (
    <div className="container-museam flex justify-center py-20">
      {error ? (
        <div className="w-full max-w-md rounded-default border border-red-100 bg-red-50 p-8 text-center">
          <p className="text-red-600">เข้าสู่ระบบด้วย Google ไม่สำเร็จ</p>
          <p className="mt-1 text-sm text-gray-500">{error}</p>
          <button onClick={() => navigate('/login', { replace: true })} className="btn-primary mt-5">
            กลับไปหน้าเข้าสู่ระบบ
          </button>
        </div>
      ) : (
        <PageLoader />
      )}
    </div>
  );
}