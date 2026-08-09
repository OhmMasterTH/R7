import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { shopApi } from '@/api';
import { useCartStore } from '@/stores/cart';
import { Card, Button, Field, Input, Textarea, PageLoader, Select } from '@/components/ui';
import { useToast } from '@/components/toast';
import { formatTHB } from '@/utils/format';

export default function Checkout() {
  const lines = useCartStore((s) => s.lines);
  const clear = useCartStore((s) => s.clear);
  const [recipient, setRecipient] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [coupon, setCoupon] = useState('');
  const [method, setMethod] = useState('promptpay');
  const [paying, setPaying] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({ queryKey: ['cart-checkout', lines, coupon], queryFn: () => shopApi.cartSummary(lines), enabled: lines.length > 0 });
  const summary = data?.data;

  const handlePay = async () => {
    if (!recipient || !phone || !address) {
      toast.error('กรุณากรอกข้อมูลผู้รับให้ครบถ้วน');
      return;
    }
    setPaying(true);
    try {
      const order = await shopApi.checkout({
        items: lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity })),
        recipient,
        phone,
        address,
        coupon_code: coupon || undefined,
      });
      await shopApi.payOrder(order.data.order_no, method);
      clear();
      toast.success('ชำระเงินสำเร็จ ขอบคุณสำหรับคำสั่งซื้อ');
      navigate('/my-orders');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ชำระเงินไม่สำเร็จ');
    } finally {
      setPaying(false);
    }
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="container-museam py-10">
      <h1 className="mb-6 text-3xl font-extrabold text-ink">ชำระเงิน</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-4 p-6 lg:col-span-2">
          <h2 className="font-bold text-ink">ข้อมูลการจัดส่ง</h2>
          <Field label="ชื่อผู้รับ">
            <Input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="ชื่อ-นามสกุล" />
          </Field>
          <Field label="เบอร์โทรศัพท์">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08x-xxx-xxxx" />
          </Field>
          <Field label="ที่อยู่จัดส่ง">
            <Textarea value={address} onChange={(e) => setAddress(e.target.value)} placeholder="บ้านเลขที่ ถนน แขวง เขต จังหวัด รหัสไปรษณีย์" />
          </Field>
          <Field label="คูปองส่วนลด">
            <Input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="ใส่รหัสคูปอง (ถ้ามี)" />
          </Field>
          <Field label="ช่องทางการชำระเงิน">
            <Select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="promptpay">PromptPay</option>
              <option value="card">บัตรเครดิต / เดบิต</option>
              <option value="banking">Mobile Banking</option>
            </Select>
          </Field>
        </Card>

        <div>
          <Card className="p-5">
            <h2 className="font-bold text-ink">สรุปยอด</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">ยอดรวม</dt><dd>{formatTHB(summary?.subtotal ?? 0)}</dd></div>
              {summary?.member_discount ? (
                <div className="flex justify-between text-primary-600"><dt>ส่วนลดสมาชิก</dt><dd>-{formatTHB(summary.member_discount)}</dd></div>
              ) : null}
              <div className="flex justify-between"><dt className="text-gray-500">ค่าจัดส่ง</dt><dd>{(summary?.subtotal ?? 0) >= 500 ? '0' : formatTHB(50)}</dd></div>
            </dl>
            <div className="mt-4 flex justify-between border-t border-gray-100 pt-4 text-base font-bold text-ink">
              <span>รวมทั้งสิ้น</span>
              <span>{formatTHB((summary?.subtotal ?? 0) - (summary?.member_discount ?? 0) + ((summary?.subtotal ?? 0) >= 500 ? 0 : 50))}</span>
            </div>
            <Button className="mt-4 w-full" loading={paying} onClick={handlePay}>
              ชำระเงิน {formatTHB((summary?.subtotal ?? 0) - (summary?.member_discount ?? 0) + ((summary?.subtotal ?? 0) >= 500 ? 0 : 50))}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}