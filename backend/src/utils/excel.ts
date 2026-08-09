import * as XLSX from 'xlsx';

export function buildWorkbook<T extends Record<string, unknown>>(rows: T[]): Buffer {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

export function parseWorkbook<T = unknown>(buffer: Buffer | Uint8Array): T[] {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const first = wb.SheetNames[0];
  if (!first) return [];
  const ws = wb.Sheets[first];
  return XLSX.utils.sheet_to_json<T>(ws, { defval: '' });
}

const GROUP_COLUMN_MAP: Record<string, 'name' | 'email' | 'phone'> = {
  'ชื่อ-นามสกุล': 'name',
  'ชื่อ': 'name',
  'ชื่อผู้ร่วม': 'name',
  name: 'name',
  Name: 'name',
  'อีเมล': 'email',
  'อีเมล (ไม่บังคับ)': 'email',
  email: 'email',
  Email: 'email',
  'เบอร์โทรศัพท์': 'phone',
  'เบอร์โทรศัพท์ (ไม่บังคับ)': 'phone',
  'โทรศัพท์': 'phone',
  phone: 'phone',
  Phone: 'phone',
};

function groupColumn(row: Record<string, unknown>, field: 'name' | 'email' | 'phone'): string {
  for (const [k, v] of Object.entries(row)) {
    if (GROUP_COLUMN_MAP[String(k).trim()] === field && v != null) {
      const s = String(v).trim();
      if (s) return s;
    }
  }
  return '';
}

export function buildGroupTemplate(): Buffer {
  const ws = XLSX.utils.aoa_to_sheet([
    ['ชื่อ-นามสกุล', 'อีเมล (ไม่บังคับ)', 'เบอร์โทรศัพท์ (ไม่บังคับ)'],
    ['สมชาย ใจดี', 'somchai@example.com', '081-234-5678'],
    ['', '', ''],
    ['', '', ''],
  ]);
  ws['!cols'] = [{ wch: 30 }, { wch: 32 }, { wch: 22 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อผู้ร่วม');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

export function parseGroupVisitors(rows: unknown[]): Array<{ name: string; email: string; phone: string }> {
  const out: Array<{ name: string; email: string; phone: string }> = [];
  for (const raw of rows) {
    if (!raw || typeof raw !== 'object') continue;
    const row = raw as Record<string, unknown>;
    const name = groupColumn(row, 'name');
    if (!name) continue;
    out.push({ name, email: groupColumn(row, 'email'), phone: groupColumn(row, 'phone') });
  }
  return out;
}
