import bcrypt from 'bcryptjs';
import { run, get } from '../database/db.js';
import { userRepo } from '../repositories/userRepo.js';
import { memberRepo } from '../repositories/memberRepo.js';
import { eventRepo } from '../repositories/eventRepo.js';
import { categoryRepo, productRepo, couponRepo } from '../repositories/shopRepo.js';
import { settingsRepo, newsRepo } from '../repositories/systemRepo.js';
import { memberNo } from '../utils/ids.js';
import { uuid } from '../utils/ids.js';
import { slugify } from '../utils/slug.js';

function exists(table: string, column: string, value: unknown): boolean {
  return !!get(`SELECT 1 FROM ${table} WHERE ${column} = ?`, value as never);
}

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export async function seed(): Promise<void> {
  console.log('[seed] starting...');

  // Roles
  const roleRows: Array<[string, string]> = [
    ['super_admin', 'Super Admin'],
    ['admin', 'Admin'],
    ['staff', 'Staff'],
    ['cashier', 'Cashier'],
    ['checker', 'Checker'],
    ['member', 'Member'],
  ];
  for (const [code, name] of roleRows) {
    if (!exists('roles', 'code', code)) run('INSERT INTO roles (code, name) VALUES (?, ?)', code, name);
  }

  // Member tiers
  const tiers: Array<[number, string, string, number, number, string]> = [
    [1, 'silver', 'Silver', 0, 0, '#9CA3AF'],
    [2, 'gold', 'Gold', 500, 5, '#F59E0B'],
    [3, 'platinum', 'Platinum', 1500, 10, '#94A3B8'],
    [4, 'vip', 'VIP', 3000, 15, '#3CB371'],
  ];
  for (const [id, code, name, min, discount, color] of tiers) {
    if (!exists('member_tiers', 'code', code)) {
      run('INSERT INTO member_tiers (id, code, name, min_points, discount_percent, color) VALUES (?, ?, ?, ?, ?, ?)', id, code, name, min, discount, color);
    }
  }

  const hash = (pw: string) => bcrypt.hashSync(pw, 10);

  // Users
  const users: Array<[string, string, string, string, string]> = [
    ['admin@museam.local', 'Admin1234', 'Super Admin', '0800000001', 'super_admin'],
    ['admin@example.com', 'Admin1234', 'Museum Admin', '0800000002', 'admin'],
    ['staff@example.com', 'Staff1234', 'Staff User', '0800000003', 'staff'],
    ['cashier@example.com', 'Cashier1234', 'Cashier', '0800000004', 'cashier'],
    ['checker@example.com', 'Checker1234', 'Checker', '0800000005', 'checker'],
    ['member@example.com', 'Member1234', 'สมชาย ใจดี', '0810000001', 'member'],
    ['wan@example.com', 'Member1234', 'วันเพ็ญ ศรีสุข', '0810000002', 'member'],
  ];

  let demoMemberUserId = 0;
  for (const [email, pw, name, phone, roleCode] of users) {
    const role = userRepo.roleByCode(roleCode);
    if (!role) continue;
    let user = userRepo.findByEmail(email);
    if (!user) {
      const id = userRepo.create({ email, password_hash: hash(pw), full_name: name, phone, role_id: role.id });
      user = userRepo.findWithRoleById(id)!;
    }
    if (roleCode === 'member' && user) {
      const member = memberRepo.findByUserId(user.id);
if (!member) {
        const mid = memberRepo.create({ user_id: user.id, member_no: memberNo(), tier_id: 1 });
        memberRepo.setQrToken(mid, uuid());
        memberRepo.addPoints(mid, 120);
        memberRepo.pointsLog(mid, { amount: 120, source: 'seed', note: 'ยินดีต้อนรับ สมาชิกใหม่' });
      }
      if (email === 'member@example.com') demoMemberUserId = user.id;
    }
  }

  // Events (exhibitions)
  const exhibitions = [
    {
      title: 'พระราชประวัติ : พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว',
      subtitle: 'นิทรรศการถาวร เรื่องราวของพระมหากษัตริย์พระองค์ที่ ๗ แห่งราชวงศ์จักรี',
      description: 'ชมพระราชประวัติของพระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว รัชกาลที่ ๗ ผ่านพระบรมฉายาลักษณ์ จดหมายเหตุ และพระราชนิพนธ์ ตั้งแต่พระราชสมภพ การศึกษาในยุโรป การเสด็จขึ้นครองราชย์ ตลอดจนเหตุการณ์สำคัญแห่งแผ่นดิน',
      category: 'พระราชประวัติ',
      image: '/images/exhibitions/king-portrait.jpg',
      banner: '/images/exhibitions/prince-sukhothai.jpg',
      price: 80,
      capacity: 300,
      venue: 'ชั้น 2',
      featured: 1,
      exhibition_kind: 'permanent',
      round_template: [
        { label: 'รอบเช้า', start_time: '09:00', end_time: '10:00', price: 80, capacity: 300 },
        { label: 'รอบบ่าย', start_time: '13:00', end_time: '14:00', price: 80, capacity: 300 },
      ],
    },
    {
      title: 'สมเด็จพระนางเจ้ารำไพพรรณี พระบรมราชินี',
      subtitle: 'นิทรรศการถาวร พระราชประวัติและพระราชกรณียกิจของราชินีแห่งรัชกาลที่ ๗',
      description: 'เรียนรู้พระราชประวัติและพระราชกรณียกิจของสมเด็จพระนางเจ้ารำไพพรรณี พระบรมราชินี พระสหายคู่พระราชหฤทัย ผ่านสิ่งของส่วนพระองค์ ภาพถ่าย และพระราชจดหมายที่ทรงมีพระราชปฏิสัมพันธ์กับบุคคลสำคัญ',
      category: 'พระราชประวัติ',
      image: '/images/exhibitions/rambai.jpg',
      banner: null,
      price: 80,
      capacity: 250,
      venue: 'ชั้น 4',
      featured: 1,
      exhibition_kind: 'permanent',
      round_template: [
        { label: 'รอบเช้า', start_time: '09:00', end_time: '10:00', price: 80, capacity: 250 },
        { label: 'รอบบ่าย', start_time: '13:00', end_time: '14:00', price: 80, capacity: 250 },
      ],
    },
    {
      title: 'ของรักของโปรด : ข้าวของเครื่องใช้ส่วนพระองค์',
      subtitle: 'นิทรรศการถาวร ของใช้ส่วนพระองค์และพระราชวงศ์',
      description: 'จัดแสดงข้าวของเครื่องใช้ส่วนพระองค์ของพระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัวและพระราชวงศ์ ทั้งเครื่องถ้วยชาม ช้อนส้อม เครื่องแก้ว และของสะสมสุดโปรด พร้อมเรื่องเล่าจากผู้ใกล้ชิดเบื้องพระยุคลบาท',
      category: 'โบราณวัตถุ',
      image: '/images/exhibitions/belongings.jpg',
      banner: null,
      price: 80,
      capacity: 200,
      venue: 'ชั้น 3',
      featured: 0,
      exhibition_kind: 'permanent',
      round_template: [
        { label: 'รอบเช้า', start_time: '09:00', end_time: '10:00', price: 80, capacity: 200 },
        { label: 'รอบบ่าย', start_time: '13:00', end_time: '14:00', price: 80, capacity: 200 },
      ],
    },
    {
      title: 'จากจดหมายเหตุ : บันทึกเหตุการณ์สำคัญแห่งแผ่นดิน',
      subtitle: 'นิทรรศการหมุนเวียน เอกสารประวัติศาสตร์จากหอจดหมายเหตุ',
      description: 'พบกับเอกสารต้นฉบับ หนังสือราชการ และภาพถ่ายจากหอจดหมายเหตุ บันทึกเรื่องราวการเปลี่ยนแปลงการปกครองและเหตุการณ์สำคัญในรัชสมัยพระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว',
      category: 'จดหมายเหตุ',
      image: '/images/exhibitions/archives.jpg',
      banner: null,
      price: 100,
      capacity: 180,
      venue: 'ชั้น 1',
      featured: 0,
      exhibition_kind: 'special',
      start_date: day(2),
      end_date: day(14),
      rounds: [
        { date: day(2), start: '10:00', end: '11:00', label: 'รอบเช้า' },
        { date: day(2), start: '14:00', end: '15:00', label: 'รอบบ่าย' },
        { date: day(6), start: '10:00', end: '11:00', label: 'รอบเช้า' },
        { date: day(7), start: '13:00', end: '14:00', label: 'รอบบ่าย' },
      ],
    },
    {
      title: 'นิทรรศการพิเศษ : สมบัติล้ำค่าจากคลังในพระราชวัง',
      subtitle: 'นิทรรศการพิเศษ ฉลองวาระสำคัญ ประจำปี ๒๕๖๙',
      description: 'นิทรรศการพิเศษชวนชมสิ่งของล้ำค่าและสมบัติในราชสำนักที่เพิ่งคัดเลือกจากคลังพระคลังมาแสดงเป็นครั้งแรก พร้อมกิจกรรมพิเศษเฉพาะในช่วงนิทรรศการ',
      category: 'นิทรรศการพิเศษ',
      image: '/images/exhibitions/archives.jpg',
      banner: null,
      price: 150,
      capacity: 120,
      venue: 'ห้องนิทรรศการหมุนเวียน ชั้น 1',
      featured: 0,
      exhibition_kind: 'special',
      start_date: day(20),
      end_date: day(30),
      rounds: [
        { date: day(20), start: '09:00', end: '10:30', label: 'รอบเช้า' },
        { date: day(20), start: '14:00', end: '15:30', label: 'รอบบ่าย' },
        { date: day(27), start: '09:00', end: '10:30', label: 'รอบเช้า' },
      ],
    },
  ];

  const workshops = [
    {
      title: 'เวิร์กชอปวาดภาพสีน้ำ : สถาปัตยกรรมไทยสมัยรัชกาลที่ 6-7',
      subtitle: 'วาดภาพอาคารกรมโยธาธิการเดิมด้วยสีน้ำ',
      description: 'ลงมือวาดภาพสถาปัตยกรรมแบบตะวันตกผสมไทยของอาคารโบราณรอบตัว พร้อมเรียนรู้เทคนิคสีน้ำจากศิลปินรับเชิญ เหมาะสำหรับผู้เริ่มต้น',
      category: 'ศิลปะ',
      image: '/images/workshops/watercolor.png',
      instructor: 'อาจารย์กมลชนก วงศ์สกุล',
      price: 350,
      capacity: 15,
      venue: 'ห้องเวิร์กชอป ชั้น 1',
      featured: 1,
      rounds: [
        { date: day(7), start: '13:00', end: '16:00', label: 'รอบบ่าย' },
        { date: day(14), start: '09:00', end: '12:00', label: 'รอบเช้า' },
      ],
    },
    {
      title: 'เวิร์กชอปประดิษฐ์มาลัยไทย',
      subtitle: 'สานต่อภูมิปัญญาการประดิษฐ์มาลัย',
      description: 'เรียนรู้การประดิษฐ์มาลัยสดและมาลัยกระดาษแบบไทยประเพณี ฝึกฝนความปราณีตเพื่อใช้ในพิธีและโอกาสสำคัญ',
      category: 'งานฝีมือ',
      image: '/images/workshops/garland.jpg',
      instructor: 'ครูช่าง มาลัย ศรีสุพรรณ',
      price: 250,
      capacity: 20,
      venue: 'ห้องเวิร์กชอป ชั้น 1',
      featured: 1,
      rounds: [
        { date: day(8), start: '09:00', end: '12:00', label: 'รอบเช้า' },
        { date: day(15), start: '13:00', end: '16:00', label: 'รอบบ่าย' },
      ],
    },
    {
      title: 'เวิร์กชอปนักจดหมายเหตุรุ่นเยาว์',
      subtitle: 'สำหรับเด็ก 8-14 ปี เขียนจดหมายเหตุและจดหมายถึงราชินี',
      description: 'ชวนเด็ก ๆ เรียนรู้งานของนักจดหมายเหตุ ผ่านการคัดลอกจดหมายเก่า การประทับตรา และการเขียนจดหมายไทยโบราณ พร้อมทำสมุดบันทึกเป็นของที่ระลึก',
      category: 'ครอบครัว',
      image: '/images/workshops/junior.jpg',
      instructor: 'ทีมงานพิพิธภัณฑ์',
      price: 150,
      capacity: 25,
      venue: 'ห้องเวิร์กชอปเด็ก',
      featured: 0,
      rounds: [
        { date: day(9), start: '10:00', end: '12:00', label: 'รอบเช้า' },
      ],
    },
  ];

  const events = [...exhibitions, ...workshops].map((e, i) => ({
    ...e,
    type: i < exhibitions.length ? 'exhibition' : 'workshop' as const,
  }));

  for (const raw of events) {
    const ev = raw as Record<string, unknown>;
    if (exists('events', 'slug', slugify(String(ev.title)))) continue;
    const isPermanent = ev.exhibition_kind === 'permanent' && Array.isArray(ev.round_template);
    const isSpecial = ev.exhibition_kind === 'special';
    const id = eventRepo.create({
      type: ev.type as never,
      exhibition_kind: (ev.exhibition_kind as 'permanent' | 'special' | undefined) ?? null,
      round_template: isPermanent ? JSON.stringify(ev.round_template) : null,
      title: ev.title as string,
      slug: slugify(String(ev.title)),
      subtitle: (ev.subtitle as string) ?? null,
      description: (ev.description as string) ?? null,
      category: (ev.category as string) ?? null,
      image: (ev.image as string) ?? null,
      banner: (ev.banner as string) ?? null,
      instructor: (ev.instructor as string) ?? null,
      price: Number(ev.price ?? 0),
      capacity: Number(ev.capacity ?? 0),
      venue: (ev.venue as string) ?? null,
      is_featured: Number(ev.featured ?? 0),
      start_date: isSpecial ? ((ev.start_date as string) ?? null) : null,
      end_date: isSpecial ? ((ev.end_date as string) ?? null) : null,
    });
    if (isPermanent) {
      eventRepo.setPermanentTemplate(id, ev.round_template as never);
    } else {
      for (const r of (ev.rounds as Array<{ date: string; start: string; end?: string; label?: string }>)) {
        eventRepo.createRound({ event_id: id, date: r.date, start_time: r.start, end_time: r.end ?? null, label: r.label ?? null, price: Number(ev.price ?? 0), capacity: Number(ev.capacity ?? 0) });
      }
    }
  }

  // Products
  const categories = [
    ['ของที่ระลึก', 'souvenir'],
    ['หนังสือ', 'books'],
    ['เสื้อผ้า', 'apparel'],
    ['เครื่องเขียน', 'stationery'],
  ];
  for (const [name, slug] of categories) {
    if (!exists('product_categories', 'slug', slug)) categoryRepo.create(name, slug);
  }
  const cat = (name: string) => categoryRepo.findByName(name)?.id ?? null;

  const products = [
    { name: 'พระบรมฉายาลักษณ์ รัชกาลที่ 7 กรอบทอง', category: 'ของที่ระลึก', price: 850, compare: null, stock: 30, featured: 1, image: '/images/products/portrait.jpg', desc: 'พระบรมฉายาลักษณ์พิมพ์สีคุณภาพสูง กรอบไม้สีทองลายไทย ขนาด A5' },
    { name: 'หนังสือ "พระราชประวัติ รัชกาลที่ 7" ฉบับภาพ', category: 'หนังสือ', price: 590, compare: 650, stock: 40, featured: 1, image: '/images/products/book.jpg', desc: 'หนังสือพระราชประวัติพร้อมภาพถ่ายหายากจากหอจดหมายเหตุ 160 หน้า' },
    { name: 'ที่คั่นหนังสือลายไทยสีทอง', category: 'เครื่องเขียน', price: 120, compare: 150, stock: 200, featured: 1, image: '/images/products/bookmark.jpg', desc: 'ที่คั่นหนังสือโลหะเคลือบทอง ลายไทยปราณีต พร้อมซองของขวัญ' },
    { name: 'เสื้อยืดลายช้างเผือก รัชกาลที่ 7', category: 'เสื้อผ้า', price: 320, compare: null, stock: 60, featured: 0, image: '/images/products/shirt.jpg', desc: 'เสื้อยืดคอตตอน 100% ลายช้างเผือกในพระสุพรรณบัฏ' },
    { name: 'ชุดโปสการ์ดภาพสถาปัตยกรรมเก่า', category: 'เครื่องเขียน', price: 180, compare: null, stock: 80, featured: 0, image: '/images/products/postcards.jpg', desc: 'โปสการ์ดภาพถ่ายอาคารเก่าแก่ในกรุงเทพฯ 12 ใบ พร้อมคำอธิบาย' },
    { name: 'แก้วมัคภาพพระที่นั่งไอศวรรย์ทิพยอาสน์', category: 'ของที่ระลึก', price: 260, compare: 300, stock: 50, featured: 1, image: '/images/products/mug.jpg', desc: 'แก้วมัคเซรามิกพิมพ์ภาพพระที่นั่งไอศวรรย์ทิพยอาสน์' },
    { name: 'สมุดจดบันทึกปกผ้าลายไทย', category: 'เครื่องเขียน', price: 190, compare: null, stock: 90, featured: 0, image: '/images/products/notebook.jpg', desc: 'สมุดปกผ้าลายไทยตราประจำสถาบันพระปกเกล้า ขนาด A5' },
    { name: 'ผ้าพันคอไหมลายไทยคลาสสิก', category: 'เสื้อผ้า', price: 450, compare: 520, stock: 25, featured: 0, image: '/images/products/scarf.jpg', desc: 'ผ้าพันคอไหมแท้ ลายไทยคลาสสิกสีน้ำตาลทอง' },
  ];
  for (const p of products) {
    if (exists('products', 'slug', slugify(p.name))) continue;
    productRepo.create({ name: p.name, slug: slugify(p.name), description: p.desc, category_id: cat(p.category), price: p.price, compare_price: p.compare, stock: p.stock, is_featured: p.featured, image: p.image });
  }

  // Coupons
  const coupons = [
    { code: 'WELCOME10', type: 'percent', value: 10, min_order: 0, max_use: 1000, scope: 'both' },
    { code: 'SAVE50', type: 'fixed', value: 50, min_order: 300, max_use: 500, scope: 'shop' },
    { code: 'BOOKING20', type: 'percent', value: 20, min_order: 500, max_use: 500, scope: 'booking' },
  ];
  for (const c of coupons) {
    if (exists('coupons', 'code', c.code)) continue;
    couponRepo.create(c);
  }

  // News
  const news = [
    { title: 'เปิดนิทรรศการหมุนเวียน "จากจดหมายเหตุ" ครั้งแรกของปี 2569', summary: 'พบเอกสารต้นฉบับและภาพถ่ายหายากจากหอจดหมายเหตุ ชั้น 1', content: 'พิพิธภัณฑ์เปิดให้ชมเอกสารประวัติศาสตร์ฉบับจริง พร้อมกิจกรรมบรรยายพิเศษโดยนักจดหมายเหตุ ทุกวันเสาร์-อาทิตย์', image: '/images/news/archives.png' },
    { title: 'ประกาศวันปิดทำการประจำปี 2569', summary: 'ปิดปรับปรุงระหว่างวันที่ 1-3 พฤษภาคม 2569 และหยุดทุกวันจันทร์', content: 'เพื่อความปลอดภัยของผู้เข้าชม พิพิธภัณฑ์จะปิดปรับปรุงอาคารระหว่างวันที่ 1-3 พฤษภาคม 2569', image: '/images/news/closed.png' },
    { title: 'เปิดรับสมัครสมาชิกรายปี รับสิทธิพิเศษเข้าชมนิทรรศการถาวร', summary: 'สมาชิกรับส่วนลดค่าเข้าชมและสินค้าในร้านพิพิธภัณฑ์ตลอดทั้งปี', content: 'สมัครสมาชิกรายปีวันนี้ รับสิทธิเข้าชมนิทรรศการถาวรไม่จำกัดครั้ง และส่วนลด 10% ในร้านของที่ระลึก', image: '/images/news/membership.png' },
  ];
  for (const n of news) {
    if (exists('news', 'slug', slugify(n.title))) continue;
    newsRepo.create({ ...n, slug: slugify(n.title), published_at: new Date().toISOString() });
  }

  // Settings
  const defaults: Record<string, [string, string]> = {
    'museum.name': ['พิพิธภัณฑ์พระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว', 'general'],
    'museum.tagline': ['เฉลิมพระเกียรติและรำลึกถึงพระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว รัชกาลที่ ๗', 'general'],
    'museum.logo': ['/logo.jpg', 'general'],
    'museum.banner': ['/images/banner.jpg', 'general'],
    'museum.description': ['พิพิธภัณฑ์ในความดูแลของสถาบันพระปกเกล้า ณ อาคารกรมโยธาธิการเดิม รวบรวมข้าวของเครื่องใช้ส่วนพระองค์ของพระบาทสมเด็จพระปกเกล้าเจ้าอยู่หัว และสมเด็จพระนางเจ้ารำไพพรรณี พระบรมราชินี พร้อมภาพถ่าย เอกสาร และพระราชประวัติ', 'general'],
    'museum.address': ['อาคารกรมโยธาธิการเดิม ทางแยกผ่านฟ้าลีลาศ เขตป้อมปราบศัตรูพ่าย กรุงเทพมหานคร 10100', 'general'],
    'museum.phone': ['02-224-3155', 'general'],
    'museum.email': ['info@kingprajadhipokmuseum.org', 'general'],
    'museum.opening_hours': ['{"mon_fri":"09:00-17:00","sat_sun":"09:00-18:00","closed":["วันจันทร์"]}', 'general'],
    'payment.promptpay_id': [String(coupons.length || 0), 'payment'],
    'social.google_login': ['{"enabled":false}', 'social'],
    'social.facebook_login': ['{"enabled":false}', 'social'],
    'social.line_login': ['{"enabled":false}', 'social'],
  };
  defaults['payment.promptpay_id'][0] = '090-000-0000';
  for (const [key, [value, group]] of Object.entries(defaults)) {
    if (!get('SELECT 1 FROM settings WHERE key = ?', key)) settingsRepo.set(key, value, group);
  }

  console.log('[seed] complete');
}

