import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-7xl font-extrabold text-primary-500">404</p>
      <h1 className="mt-4 text-2xl font-bold text-ink">ไม่พบหน้าที่คุณค้นหา</h1>
      <p className="mt-2 text-gray-500">หน้าอาจถูกย้ายหรือถูกลบออกไปแล้ว</p>
      <Link to="/" className="btn-primary mt-6">กลับหน้าแรก</Link>
    </div>
  );
}