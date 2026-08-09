const THAI_MAP: Record<string, string> = {
  '\u0e01': 'k', '\u0e02': 'kh', '\u0e03': 'kh', '\u0e04': 'kh', '\u0e05': 'kh', '\u0e06': 'kh', '\u0e07': 'ng',
  '\u0e08': 'ch', '\u0e09': 'ch', '\u0e0a': 'ch', '\u0e0b': 's', '\u0e0c': 'ch', '\u0e0d': 'y',
  '\u0e0e': 'd', '\u0e0f': 't', '\u0e10': 'th', '\u0e11': 'th', '\u0e12': 'th', '\u0e13': 'n',
  '\u0e14': 'd', '\u0e15': 't', '\u0e16': 'th', '\u0e17': 'th', '\u0e18': 'th', '\u0e19': 'n',
  '\u0e1a': 'b', '\u0e1b': 'p', '\u0e1c': 'ph', '\u0e1d': 'f', '\u0e1e': 'ph', '\u0e1f': 'f', '\u0e20': 'ph', '\u0e21': 'm',
  '\u0e22': 'y', '\u0e23': 'r', '\u0e24': 'l', '\u0e27': 'w', '\u0e28': 's', '\u0e29': 's', '\u0e2a': 's', '\u0e2b': 'h', '\u0e2c': 'l', '\u0e2e': 'h',
  '\u0e30': 'a', '\u0e31': 'a', '\u0e32': 'a', '\u0e33': 'am', '\u0e34': 'i', '\u0e35': 'i', '\u0e36': 'ue', '\u0e37': 'ue', '\u0e38': 'u', '\u0e39': 'u',
  '\u0e40': 'e', '\u0e41': 'ae', '\u0e42': 'o', '\u0e43': 'ai', '\u0e44': 'ai',
  '\u0e48': '', '\u0e49': '', '\u0e4a': '', '\u0e4b': '', '\u0e4c': '', '\u0e47': '', '\u0e46': '', '\u0e2f': '',
};

function fallbackHash(text: string): string {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `item-${h.toString(36)}`;
}

export function slugify(text: string): string {
  let out = '';
  for (const ch of String(text).toLowerCase()) {
    if (/[a-z0-9]/.test(ch)) {
      out += ch;
    } else if (ch in THAI_MAP) {
      out += THAI_MAP[ch];
    } else if (ch.charCodeAt(0) >= 0x0e00 && ch.charCodeAt(0) <= 0x0e7f) {
      out += ' ';
    } else {
      out += ' ';
    }
  }
  const slug = out.replace(/\s+/g, '-').replace(/-+/g, '-').replace(/(^-|-$)/g, '').slice(0, 120);
  return slug || fallbackHash(String(text));
}
