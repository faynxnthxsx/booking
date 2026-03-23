'use client';

import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS, th } from 'date-fns/locale'; // ✅ แก้จาก frrom เป็น from
import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = { en: enUS, th };
const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales });

export default function CalendarClient({ initialEvents, locale }: { initialEvents: any[], locale: string }) {
  // แปลง String กลับเป็น Date Object สำหรับ Calendar
  const events = initialEvents.map(event => ({
    ...event,
    start: new Date(event.start),
    end: new Date(event.end)
  }));

  return (
    <>
      <div className="bg-[#252d3d] border border-[#2e3847] rounded-lg p-6" style={{ height: '600px' }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: '100%' }}
          culture={locale}
          eventPropGetter={() => ({
            style: { backgroundColor: '#00d9ff', color: '#1a1f2e', borderRadius: '5px', border: 'none' }
          })}
        />
      </div>

      {/* รายการจองด้านล่าง */}
      <div className="mt-8 space-y-3">
        <h2 className="text-2xl font-bold mb-4">Upcoming Reservations</h2>
        {events.length === 0 ? (
          <p className="text-gray-500 italic">No upcoming reservations found.</p>
        ) : (
          events.map(event => (
            <div key={event.id} className="bg-[#252d3d] border border-[#2e3847] rounded-lg p-4 flex justify-between items-center hover:border-[#00d9ff] transition-colors">
              <div>
                <h3 className="font-bold text-white">{event.resource.equipment}</h3>
                <p className="text-gray-400 text-sm">Borrower: {event.resource.user}</p>
                <p className="text-gray-500 text-xs mt-1">
                  {format(event.start, 'dd MMM yyyy')} - {format(event.end, 'dd MMM yyyy')}
                </p>
              </div>
              <span className="px-3 py-1 bg-[#00d9ff] text-[#1a1f2e] rounded text-sm font-bold">
                {event.resource.status}
              </span>
            </div>
          ))
        )}
      </div>

      <style jsx global>{`
        .rbc-calendar { color: white; border: none; }
        .rbc-header { padding: 10px; font-weight: bold; color: #9ca3af; }
        .rbc-day-bg { background-color: #1a1f2e; border-color: #2e3847; }
        .rbc-month-view { border: 1px solid #2e3847; border-radius: 8px; overflow: hidden; }
        .rbc-today { background-color: #252d3d; }
        .rbc-off-range-bg { background-color: #0f121a; }
        .rbc-toolbar button { color: white; border: 1px solid #2e3847; background: #252d3d; }
        .rbc-toolbar button:hover { background: #00d9ff; color: #1a1f2e; }
        .rbc-toolbar button.rbc-active { background: #00d9ff; color: #1a1f2e; box-shadow: none; }
      `}</style>
    </>
  );
}