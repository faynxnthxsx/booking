'use client';

import { Calendar, dateFnsLocalizer, Event } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS, th } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';

// Define Interface ให้ชัดเจนแทน any
interface CalendarEvent extends Event {
  id: string;
  resource: {
    equipment: string;
    user: string;
    status: string;
  };
}

const locales = {
  'en': enUS,
  'th': th,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

export default function CalendarClient({ initialEvents, locale }: { initialEvents: any[], locale: string }) {
  
  const events: CalendarEvent[] = initialEvents.map(event => ({
    ...event,
    start: new Date(event.start),
    end: new Date(event.end)
  }));

  const lang = locale === 'th' ? 'th' : 'en';

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-[#1e2533] border border-white/5 rounded-2xl p-6 shadow-2xl overflow-hidden" style={{ height: '700px' }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          culture={lang}
          className="custom-calendar"
          eventPropGetter={() => ({
            className: "bg-cyan-500/20 border-l-4 border-cyan-500 text-cyan-100 rounded-md px-2",
          })}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {events.length === 0 ? (
          <p className="col-span-full text-gray-500 text-center py-12 border border-dashed border-white/10 rounded-2xl">
            No active reservations found.
          </p>
        ) : (
          events.map(event => (
            <div key={event.id} className="bg-[#1e2533] border border-white/5 p-5 rounded-2xl hover:border-cyan-500/50 transition-all group">
              <div className="flex justify-between items-start mb-3">
                <span className="px-2 py-1 bg-cyan-500/10 text-cyan-400 text-[10px] font-bold uppercase rounded tracking-tighter">
                  {event.resource.status}
                </span>
                <p className="text-xs text-gray-500">{format(event.start as Date, 'dd MMM yyyy')}</p>
              </div>
              <h3 className="text-lg font-bold text-white group-hover:text-cyan-400 transition-colors">{event.resource.equipment}</h3>
              <p className="text-gray-400 text-sm mt-1 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-gray-600 rounded-full" />
                {event.resource.user}
              </p>
            </div>
          ))
        )}
      </div>

      <style jsx global>{`
        .rbc-calendar { font-family: inherit; color: #e2e8f0; }
        .rbc-off-range-bg { background: #131823; }
        .rbc-header { border-bottom: 1px solid rgba(255,255,255,0.05) !important; padding: 12px !important; color: #64748b; text-transform: uppercase; font-size: 0.75rem; }
        .rbc-day-bg { border-left: 1px solid rgba(255,255,255,0.05) !important; }
        .rbc-month-view, .rbc-time-view { border: none !important; }
        .rbc-today { background: rgba(0,217,255,0.03) !important; }
        .rbc-toolbar button { color: #94a3b8; border: 1px solid rgba(255,255,255,0.1); background: transparent; border-radius: 8px; margin: 0 2px; }
        .rbc-toolbar button:hover { background: rgba(255,255,255,0.05); color: white; }
        .rbc-toolbar button.rbc-active { background: #06b6d4 !important; color: #0f172a !important; font-weight: bold; }
      `}</style>
    </div>
  );
}