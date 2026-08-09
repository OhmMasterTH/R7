import { useMemo, useState } from 'react';
import { formatDate } from '@/utils/format';

const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

type RoundLike = { date: string };

export function BookingCalendar({
  dates,
  selectedDate,
  onSelect,
}: {
  dates: RoundLike[];
  selectedDate: string;
  onSelect: (date: string) => void;
}) {
  const available = useMemo(() => {
    const set = new Set<string>();
    for (const r of dates) set.add(r.date);
    return set;
  }, [dates]);

  const months = useMemo(() => {
    const set = new Set<string>();
    for (const d of available) set.add(d.slice(0, 7));
    return [...set].sort();
  }, [available]);

  const [view, setView] = ReactViewMonth(selectedDate, months);

  const cells = useMemo(() => {
    const [y, m] = view.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const offset = first.getDay();
    const total = new Date(y, m, 0).getDate();
    const list: (string | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= total; d++) {
      list.push(`${view}-${String(d).padStart(2, '0')}`);
    }
    return list;
  }, [view]);

  const monthLabel = useMemo(() => {
    const [y, m] = view.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
  }, [view]);

  return (
    <div>
      <div className="mt-4 rounded-2xl border border-gold-100 bg-mist/60 p-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setView((v) => prevMonth(v, months))}
            disabled={months.indexOf(view) <= 0}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gold-700 transition hover:bg-gold-100 disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="เดือนก่อนหน้า"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <p className="font-ui text-sm font-bold tracking-wide text-ink">{monthLabel}</p>
          <button
            type="button"
            onClick={() => setView((v) => nextMonth(v, months))}
            disabled={months.indexOf(view) >= months.length - 1}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gold-700 transition hover:bg-gold-100 disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="เดือนถัดไป"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((w) => (
            <span key={w} className="py-1 text-xs font-semibold text-gray-400">
              {w}
            </span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={`x-${i}`} />;
            const isAvailable = available.has(d);
            const isSelected = d === selectedDate;
            const num = Number(d.slice(-2));
            return (
              <button
                key={d}
                type="button"
                disabled={!isAvailable}
                onClick={() => isAvailable && onSelect(d)}
                className={`flex h-11 flex-col items-center justify-center rounded-xl text-sm transition ${
                  isSelected
                    ? 'bg-primary-600 text-white shadow-lift ring-2 ring-gold-400'
                    : isAvailable
                      ? 'cursor-pointer text-ink hover:bg-primary-50 hover:text-primary-700'
                      : 'cursor-not-allowed text-gray-300'
                }`}
              >
                <span className={`leading-none ${isSelected ? 'font-bold' : isAvailable ? 'font-semibold' : ''}`}>
                  {num}
                </span>
                <span
                  className={`mt-1 h-1 w-1 rounded-full ${
                    isSelected ? 'bg-gold-300' : isAvailable ? 'bg-gold-500' : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gold-500" /> มีรอบ
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gray-300" /> ไม่มีรอบ
          </span>
        </div>
      </div>

      {selectedDate && (
        <p className="mt-3 text-center text-xs font-medium text-gray-500">
          วันที่เลือก: <span className="font-bold text-primary-600">{formatDate(selectedDate)}</span>
        </p>
      )}
    </div>
  );
}

function ReactViewMonth(selectedDate: string, months: string[]) {
  const initial = useMemo(() => {
    if (selectedDate) return selectedDate.slice(0, 7);
    return months[0] ?? new Date().toISOString().slice(0, 7);
  }, [selectedDate, months]);

  return useState(initial);
}

function prevMonth(view: string, months: string[]) {
  const idx = months.indexOf(view);
  return idx > 0 ? months[idx - 1] : view;
}

function nextMonth(view: string, months: string[]) {
  const idx = months.indexOf(view);
  return idx < months.length - 1 ? months[idx + 1] : view;
}
