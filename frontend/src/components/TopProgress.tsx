import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsFetching, useIsMutating } from '@tanstack/react-query';

export function TopProgress() {
  const { pathname } = useLocation();
  const fetching = useIsFetching();
  const mutating = useIsMutating();
  const busy = fetching > 0 || mutating > 0;

  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const navAt = useRef<number>(0);
  const trickle = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startTrickle = () => {
    if (!trickle.current) {
      trickle.current = setInterval(() => {
        setProgress((p) => (p < 85 ? Math.min(85, p + Math.max(2, (85 - p) * 0.18)) : p));
      }, 130);
    }
  };
  const stopTrickle = () => {
    if (trickle.current) {
      clearInterval(trickle.current);
      trickle.current = null;
    }
  };

  // เริ่มต้นเมื่อมีการเปลี่ยนหน้า
  useEffect(() => {
    navAt.current = Date.now();
    setProgress(12);
    setVisible(true);
    startTrickle();
  }, [pathname]);

  // จบเมื่อไม่มี query/mutation ค้างอยู่
  useEffect(() => {
    if (busy) {
      setVisible(true);
      startTrickle();
      return;
    }
    const wait = Math.max(150, 500 - (Date.now() - navAt.current));
    const t = setTimeout(() => {
      setProgress(100);
      hideTimer.current = setTimeout(() => {
        setVisible(false);
        setProgress(0);
        stopTrickle();
      }, 320);
    }, wait);
    return () => clearTimeout(t);
  }, [busy, pathname]);

  useEffect(() => {
    return () => {
      stopTrickle();
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]" role="progressbar" aria-label="กำลังโหลดหน้า">
      <div
        className="h-full rounded-r-full bg-gradient-to-r from-gold-400 via-gold-500 to-gold-600 shadow-[0_0_8px_rgba(212,175,55,0.6)] transition-[width] duration-150 ease-out"
        style={{ width: `${Math.min(100, progress)}%` }}
      />
    </div>
  );
}
