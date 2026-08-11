export function formatTHB(value: number): string {
  return new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', minimumFractionDigits: 0 }).format(value);
}

export function formatDate(value?: string | null): string {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatTime(value?: string | null): string {
  if (!value) return '';
  return value.slice(0, 5);
}

export function timeAgo(value?: string | null): string {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'เมื่อสักครู่';
  if (mins < 60) return `${mins} นาทีที่แล้ว`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ชั่วโมงที่แล้ว`;
  const days = Math.floor(hours / 24);
  return `${days} วันที่แล้ว`;
}

export function imageSrc(src?: string | null): string {
  if (!src) return '';
  if (src.startsWith('http') || src.startsWith('data:') || src.startsWith('/')) return src;
  return `/uploads/${src}`;
}

export function remainingPercent(capacity: number, booked: number): number {
  if (!capacity) return 100;
  return Math.max(0, Math.round(((capacity - booked) / capacity) * 100));
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'รอตรวจสอบ',
  pending_payment: 'รอชำระเงิน',
  approved: 'อนุมัติแล้ว',
  confirmed: 'ยืนยันแล้ว',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
  rejected: 'ถูกปฏิเสธ',
  refunded: 'คืนเงินแล้ว',
  expired: 'หมดอายุ',
  unused: 'ยังไม่ใช้',
  used: 'ใช้แล้ว',
  checked_in: 'เช็คอินแล้ว',
  available: 'พร้อมใช้',
  paid: 'ชำระแล้ว',
  unpaid: 'ยังไม่ชำระ',
  counter: 'ชำระที่เคาน์เตอร์',
  waiting: 'รอคิว',
  notified: 'แจ้งแล้ว',
  reserved: 'จองที่นั่งแล้ว',
  redeemed: 'แลกตั๋วแล้ว',
  created: 'สร้างแล้ว',
  shipped: 'จัดส่งแล้ว',
  delivered: 'ส่งถึงแล้ว',
  active: 'เปิดใช้งาน',
  draft: 'ฉบับร่าง',
  published: 'เผยแพร่',
  closed: 'ปิด',
  open: 'เปิดจอง',
  success: 'สำเร็จ',
  failed: 'ล้มเหลว',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  pending_payment: 'bg-amber-100 text-amber-700',
  approved: 'bg-sky-100 text-sky-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-600',
  rejected: 'bg-red-100 text-red-600',
  refunded: 'bg-rose-100 text-rose-600',
  expired: 'bg-gray-200 text-gray-600',
  unused: 'bg-gray-100 text-gray-600',
  used: 'bg-emerald-100 text-emerald-700',
  checked_in: 'bg-emerald-100 text-emerald-700',
  available: 'bg-gray-100 text-gray-600',
  paid: 'bg-emerald-100 text-emerald-700',
  unpaid: 'bg-red-100 text-red-600',
  counter: 'bg-indigo-100 text-indigo-700',
  waiting: 'bg-amber-100 text-amber-700',
  notified: 'bg-sky-100 text-sky-700',
  reserved: 'bg-indigo-100 text-indigo-700',
  redeemed: 'bg-emerald-100 text-emerald-700',
  created: 'bg-emerald-100 text-emerald-700',
  shipped: 'bg-sky-100 text-sky-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  active: 'bg-emerald-100 text-emerald-700',
  draft: 'bg-gray-200 text-gray-600',
  published: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-gray-200 text-gray-600',
  open: 'bg-emerald-100 text-emerald-700',
  success: 'bg-emerald-100 text-emerald-700',
  failed: 'bg-red-100 text-red-600',
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function statusColor(status: string): string {
  return STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-600';
}