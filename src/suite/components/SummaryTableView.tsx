import React from 'react';
import { Mail } from 'lucide-react';
import { SuiteItinerary } from '../types';

interface SummaryTableViewProps {
  itinerary: SuiteItinerary;
  onInquireHotelForDay: (dayNumber: number) => void;
}

export const SummaryTableView: React.FC<SummaryTableViewProps> = ({
  itinerary,
  onInquireHotelForDay,
}) => {
  const totalEstimated = itinerary.days.reduce((sum, d) => sum + Number(d.estimatedCost || 0), 0);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Operational Summary Matrix — {itinerary.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Ref: {itinerary.referenceCode} · Client: {itinerary.clientName} ({itinerary.pax} Pax) ·{' '}
            {itinerary.startDate} to {itinerary.endDate}
          </p>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Estimated Circuit Sum</div>
          <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {itinerary.currency} {totalEstimated.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4">Day</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Destination</th>
              <th className="py-3 px-4">Circuit Focus</th>
              <th className="py-3 px-4">Accommodation</th>
              <th className="py-3 px-4">Board</th>
              <th className="py-3 px-4">Transport</th>
              <th className="py-3 px-4 text-right">Est. ({itinerary.currency})</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {itinerary.days.map((day) => (
              <tr key={day.dayNumber} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                <td className="py-3 px-4 font-bold tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                  Day {day.dayNumber}
                </td>
                <td className="py-3 px-4 tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  {day.date || '—'}
                </td>
                <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                  {day.destination}
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-xs">
                  {day.title}
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                  {day.accommodation || 'TBD'}
                </td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                  {day.meals}
                </td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-[190px]">
                  {day.transport}
                </td>
                <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                  {Number(day.estimatedCost || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onInquireHotelForDay(day.dayNumber)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium cursor-pointer"
                  >
                    <Mail className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Inquire</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-xs font-bold">
              <td colSpan={7} className="py-3 px-4 text-right text-slate-700 dark:text-slate-300">
                Total Circuit Day Estimates ({itinerary.days.length} Days)
              </td>
              <td className="py-3 px-4 text-right tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                {itinerary.currency}{' '}
                {totalEstimated.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
