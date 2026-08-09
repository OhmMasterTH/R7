import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import thLocale from '@fullcalendar/core/locales/th';
import type { EventInput, EventContentArg } from '@fullcalendar/core';
import { adminApi } from '@/api';
import { Card, Spinner } from '@/components/ui';
import { statusLabel } from '@/utils/format';
import type { BookingCalendarEntry } from '@/types';

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  pending_payment: '#f59e0b',
  approved: '#10b981',
  confirmed: '#10b981',
  completed: '#14b8a6',
  cancelled: '#ef4444',
  refunded: '#f43f5e',
  rejected: '#f43f5e',
  expired: '#9ca3af',
};

function color(status: string): string {
  return STATUS_COLORS[status] ?? '#0ea5e9';
}

function toEvents(entries: BookingCalendarEntry[]): EventInput[] {
  return entries
    .filter((e) => e.date)
    .map((e) => {
      const start = e.start_time ? `${e.date}T${e.start_time.slice(0, 5)}` : `${e.date}T00:00`;
      const end = e.end_time ? `${e.date}T${e.end_time.slice(0, 5)}` : undefined;
      return {
        id: `item-${e.item_id}`,
        title: `${e.booking_no} · ${e.event_title}`,
        start,
        end,
        backgroundColor: color(e.booking_status),
        borderColor: color(e.booking_status),
        display: 'block',
        extendedProps: { entry: e },
      } as EventInput;
    });
}

export function AdminBookingCalendar({ status }: { status: string }) {
  const navigate = useNavigate();
  const [range, setRange] = useState<{ from: string; to: string }>(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = d.getMonth();
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      from: `${y}-${pad(m + 1)}-01`,
      to: `${y}-${pad(m + 1)}-${pad(new Date(y, m + 1, 0).getDate())}`,
    };
  });

  const { data, isLoading } = useQuery<{ data: BookingCalendarEntry[] }>({
    queryKey: ['admin-bookings-calendar', status, range.from, range.to],
    queryFn: () => adminApi.bookingsCalendar({ status: status || undefined, from: range.from, to: range.to }),
  });

  const entries = data?.data ?? [];
  const events = useMemo(() => toEvents(entries), [entries]);

  const renderEvent = (arg: EventContentArg) => {
    const e = arg.event.extendedProps.entry as BookingCalendarEntry | undefined;
    const displayTime = arg.timeText ? `${arg.timeText} ` : '';
    return (
      <div className="truncate px-1 py-0.5 text-xs leading-tight">
        <span className="font-semibold">{e?.booking_no}</span>
        <span className="mx-1 opacity-70">{arg.event.title.split(' · ')[1] ?? ''}</span>
        <span className="opacity-70">{displayTime}</span>
      </div>
    );
  };

  return (
    <Card className="p-4">
      {isLoading ? (
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          locale={thLocale}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          buttonText={{ today: 'วันนี้', month: 'เดือน', week: 'สัปดาห์', day: 'วัน' }}
          events={events}
          eventContent={renderEvent}
          eventClick={(info) => {
            const entry = info.event.extendedProps.entry as BookingCalendarEntry | undefined;
            if (entry) navigate(`/admin/bookings/${entry.booking_no}`);
          }}
          datesSet={(arg) => {
            setRange({
              from: arg.startStr.slice(0, 10),
              to: arg.endStr.slice(0, 10),
            });
          }}
          dayMaxEvents={3}
          titleFormat={{ year: 'numeric', month: 'long' }}
        />
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-gray-500">สถานะ:</span>
        {['pending', 'pending_payment', 'approved', 'confirmed', 'completed', 'cancelled', 'refunded'].map((s) => (
          <span key={s} className="flex items-center gap-1.5 text-xs text-gray-600">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[s] }} />
            {statusLabel(s)}
          </span>
        ))}
      </div>
    </Card>
  );
}