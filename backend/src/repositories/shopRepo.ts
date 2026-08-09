import { all, get, run } from './base.js';
import type { Product, Order } from '../types/index.js';

export const categoryRepo = {
  list() {
    return all<Record<string, unknown>>(
      `SELECT c.*, COUNT(p.id) AS product_count FROM product_categories c
       LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.name`,
    );
  },
  findByName(name: string) {
    return get<{ id: number; name: string; slug: string }>('SELECT * FROM product_categories WHERE name = ?', name);
  },
  create(name: string, slug: string): number {
    return run('INSERT INTO product_categories (name, slug) VALUES (?, ?)', name, slug).lastInsertRowid;
  },
  update(id: number, fields: Partial<{ name: string; slug: string }>): void {
    const entries = Object.entries(fields).filter(([, v]) => v !== undefined);
    if (!entries.length) return;
    run(`UPDATE product_categories SET ${entries.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },
  remove(id: number): void {
    run('UPDATE products SET category_id = NULL WHERE category_id = ?', id);
    run('DELETE FROM product_categories WHERE id = ?', id);
  },
};

export const productRepo = {
  list(options: { category?: number | string; search?: string; status?: string; featured?: boolean; limit?: number; offset?: number } = {}) {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.category) { conds.push('p.category_id = ?'); params.push(options.category as number); }
    if (options.search) { conds.push('(p.name LIKE ? OR p.description LIKE ?)'); const s = `%${options.search}%`; params.push(s, s); }
    if (options.status) { conds.push('p.status = ?'); params.push(options.status); }
    if (options.featured) { conds.push('p.is_featured = 1'); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    return all<Product & { category_name?: string | null }>(
      `SELECT p.*, c.name AS category_name FROM products p
       LEFT JOIN product_categories c ON c.id = p.category_id ${where}
       ORDER BY p.is_featured DESC, p.created_at DESC LIMIT ? OFFSET ?`,
      ...params,
      options.limit ?? 50,
      options.offset ?? 0,
    );
  },

  count(options: { category?: number | string; search?: string } = {}): number {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.category) { conds.push('p.category_id = ?'); params.push(options.category as number); }
    if (options.search) { conds.push('(p.name LIKE ? OR p.description LIKE ?)'); const s = `%${options.search}%`; params.push(s, s); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const row = get<{ c: number }>(`SELECT COUNT(*) AS c FROM products p ${where}`, ...params);
    return row?.c ?? 0;
  },

  findById(id: number) {
    return get<Product & { category_name?: string | null }>(
      `SELECT p.*, c.name AS category_name FROM products p LEFT JOIN product_categories c ON c.id = p.category_id WHERE p.id = ?`,
      id,
    );
  },

  create(data: Partial<Product> & { name: string }): number {
    return run(
      `INSERT INTO products (name, slug, description, category_id, price, compare_price, image, stock, status, is_featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      data.name,
      data.slug ?? null,
      data.description ?? null,
      data.category_id ?? null,
      data.price ?? 0,
      data.compare_price ?? null,
      data.image ?? null,
      data.stock ?? 0,
      data.status ?? 'active',
      data.is_featured ?? 0,
    ).lastInsertRowid;
  },

  update(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['name', 'slug', 'description', 'category_id', 'price', 'compare_price', 'image', 'stock', 'status', 'is_featured'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    run(`UPDATE products SET ${entries.map(([k]) => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },

  adjustStock(id: number, delta: number): void {
    run('UPDATE products SET stock = MAX(0, stock + ?) WHERE id = ?', delta, id);
  },

  remove(id: number): void {
    run('DELETE FROM products WHERE id = ?', id);
  },
};

export const couponRepo = {
  findByCode(code: string) {
    return get<Record<string, unknown>>('SELECT * FROM coupons WHERE lower(code) = lower(?)', code);
  },
  list() {
    return all('SELECT * FROM coupons ORDER BY created_at DESC');
  },
  create(data: Record<string, unknown>): number {
    return run(
      `INSERT INTO coupons (code, type, value, min_order, max_use, starts_at, expires_at, scope)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      data.code, data.type, data.value ?? 0, data.min_order ?? 0, data.max_use ?? 0, data.starts_at ?? null, data.expires_at ?? null, data.scope ?? 'shop',
    ).lastInsertRowid;
  },
  update(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['value', 'min_order', 'max_use', 'starts_at', 'expires_at', 'scope', 'type'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    run(`UPDATE coupons SET ${entries.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },
  incrementUse(id: number): void {
    run('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', id);
  },
  remove(id: number): void {
    run('DELETE FROM coupons WHERE id = ?', id);
  },
};

export const orderRepo = {
  create(data: Partial<Order> & { order_no: string }): number {
    return run(
      `INSERT INTO orders (order_no, member_id, user_id, status, subtotal, discount, shipping, total, coupon_code, payment_status, recipient, phone, address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      data.order_no, data.member_id ?? null, data.user_id ?? null, data.status ?? 'pending',
      data.subtotal ?? 0, data.discount ?? 0, data.shipping ?? 0, data.total ?? 0,
      data.coupon_code ?? null, data.payment_status ?? 'unpaid',
      data.recipient ?? null, data.phone ?? null, data.address ?? null,
    ).lastInsertRowid;
  },

  findById(id: number) {
    return get<Order & Record<string, unknown>>(
      `SELECT o.*, u.email AS user_email, m.member_no FROM orders o
       LEFT JOIN users u ON u.id = o.user_id LEFT JOIN members m ON m.id = o.member_id WHERE o.id = ?`,
      id,
    );
  },

  findByNo(orderNo: string) {
    return get<Order & Record<string, unknown>>(
      `SELECT o.*, u.email AS user_email, m.member_no FROM orders o
       LEFT JOIN users u ON u.id = o.user_id LEFT JOIN members m ON m.id = o.member_id WHERE o.order_no = ?`,
      orderNo,
    );
  },

  list(options: { status?: string; userId?: number; memberId?: number; search?: string; limit?: number; offset?: number } = {}) {
    const conds: string[] = [];
    const params: (string | number)[] = [];
    if (options.status) { conds.push('o.status = ?'); params.push(options.status); }
    if (options.userId) { conds.push('o.user_id = ?'); params.push(options.userId); }
    if (options.memberId) { conds.push('o.member_id = ?'); params.push(options.memberId); }
    if (options.search) { conds.push('(o.order_no LIKE ? OR o.recipient LIKE ? OR o.phone LIKE ?)'); const s = `%${options.search}%`; params.push(s, s, s); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    return all<Order & Record<string, unknown>>(
      `SELECT o.* FROM orders o ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`,
      ...params,
      options.limit ?? 50,
      options.offset ?? 0,
    );
  },

  count(): number {
    return get<{ c: number }>('SELECT COUNT(*) AS c FROM orders')?.c ?? 0;
  },

  update(id: number, fields: Partial<Record<string, unknown>>): void {
    const allowed = ['status', 'subtotal', 'discount', 'shipping', 'total', 'coupon_code', 'payment_status', 'recipient', 'phone', 'address', 'tracking_no', 'carrier', 'paid_at'];
    const entries = Object.entries(fields).filter(([k]) => allowed.includes(k) && fields[k] !== undefined);
    if (!entries.length) return;
    run(`UPDATE orders SET ${entries.map(([k]) => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`, ...entries.map(([, v]) => v as never), id);
  },

  addItem(orderId: number, data: { product_id?: number | null; product_name: string; unit_price: number; quantity: number; line_total: number }): void {
    run(
      'INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?)',
      orderId, data.product_id ?? null, data.product_name, data.unit_price, data.quantity, data.line_total,
    );
  },

  items(orderId: number) {
    return all('SELECT * FROM order_items WHERE order_id = ?', orderId);
  },
};
