import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  Compass, 
  AlertTriangle, 
  CheckCircle2, 
  Plus, 
  RotateCcw, 
  Edit3, 
  Trash2, 
  ChevronRight, 
  Sparkles,
  Plane,
  Car,
  BellRing
} from 'lucide-react';
import { TourBooking } from '../../types/accounting';

export interface ScheduleItem {
  id: string;
  title: string;
  time: string; // e.g. "09:30 AM"
  date: string; // "YYYY-MM-DD"
  type: 'meeting' | 'travel_itinerary' | 'client_consultation' | 'financial_review';
  location: string;
  attendees?: string[];
  status: 'scheduled' | 'rescheduled' | 'completed' | 'cancelled';
  notes?: string;
  bookingNumber?: string;
}

const DEFAULT_SCHEDULE: ScheduleItem[] = [
  {
    id: 'sch-1',
    title: 'Executive Financial & Ledger Audit',
    time: '09:00 AM',
    date: new Date().toISOString().split('T')[0],
    type: 'financial_review',
    location: 'Stark Industries Boardroom / Virtual',
    attendees: ['CFO', 'Lead Auditor', 'Sir'],
    status: 'scheduled',
    notes: 'Review month-end operating margin and tax clearing position.'
  },
  {
    id: 'sch-2',
    title: 'VIP Chauffeur Fleet Briefing (Flight UL 504)',
    time: '11:30 AM',
    date: new Date().toISOString().split('T')[0],
    type: 'travel_itinerary',
    location: 'Bandaranaike Int Airport VIP Terminal',
    attendees: ['Chief Chauffeur', 'Guest Liaison', 'Sir'],
    status: 'scheduled',
    notes: 'Airport arrival pickup for luxury German tourist delegation.',
    bookingNumber: 'HTT-BKG-2026-001'
  },
  {
    id: 'sch-3',
    title: 'Client Tour Consultation: Ceylon Grand Tour',
    time: '02:00 PM',
    date: new Date().toISOString().split('T')[0],
    type: 'client_consultation',
    location: 'Hansana Tours Colombo Lounge',
    attendees: ['Mr. David Miller', 'Tour Director', 'Sir'],
    status: 'scheduled',
    notes: 'Finalize Sigiriya & Ella luxury rail coach bookings.'
  },
  {
    id: 'sch-4',
    title: 'Yala Safari Itinerary Logistics Departure',
    time: '04:30 PM',
    date: new Date().toISOString().split('T')[0],
    type: 'travel_itinerary',
    location: 'Yala National Park Base Camp',
    attendees: ['Senior Safari Guide', '4x4 Fleet Driver'],
    status: 'scheduled',
    notes: 'Verify 4x4 Land Cruiser readiness and tourist hotel check-in.'
  }
];

const SCHEDULE_STORAGE_KEY = 'jarvis_daily_schedule_v2';

export function loadStoredSchedule(): ScheduleItem[] {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return DEFAULT_SCHEDULE;
}

export function saveStoredSchedule(items: ScheduleItem[]): void {
  try {
    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

/**
 * Natural language parser for rescheduling meetings and itineraries
 */
export function parseNaturalLanguageScheduleCommand(
  command: string, 
  currentSchedule: ScheduleItem[]
): {
  action: 'reschedule' | 'add' | 'cancel' | 'query' | 'unknown';
  targetItem?: ScheduleItem;
  newTime?: string;
  newDate?: string;
  responseMessage: string;
} {
  const lower = command.toLowerCase().trim();

  // 1. Query Schedule
  if (
    lower.includes('what is my schedule') || 
    lower.includes('show schedule') || 
    lower.includes('check meetings') || 
    lower.includes('today schedule') ||
    lower.includes('upcoming appointments') ||
    lower.includes('daily schedule')
  ) {
    const count = currentSchedule.filter(s => s.status !== 'cancelled').length;
    return {
      action: 'query',
      responseMessage: `You have ${count} engagements on your schedule today, sir, including executive reviews and active tour itinerary departures.`
    };
  }

  // 2. Travel Itinerary Alerts Query
  if (lower.includes('itinerary') || lower.includes('travel alert') || lower.includes('upcoming travel') || lower.includes('tour departures')) {
    const itineraries = currentSchedule.filter(s => s.type === 'travel_itinerary' && s.status !== 'cancelled');
    if (itineraries.length === 0) {
      return {
        action: 'query',
        responseMessage: 'You have no pending travel itinerary alerts on the immediate docket, sir.'
      };
    }
    const titles = itineraries.map(i => `${i.title} at ${i.time}`).join(', and ');
    return {
      action: 'query',
      responseMessage: `Sir, you have ${itineraries.length} upcoming travel itineraries flagged: ${titles}. Chauffeurs and guides are alerted.`
    };
  }

  // 3. Reschedule Command (e.g. "reschedule fleet briefing to 3:00 PM" or "move financial audit to 4 PM")
  const isReschedule = 
    lower.includes('reschedule') || 
    lower.includes('move') || 
    lower.includes('postpone') || 
    lower.includes('change time of') || 
    lower.includes('push back');

  if (isReschedule) {
    // Find target item by matching keywords in title
    let target = currentSchedule.find(item => {
      const words = item.title.toLowerCase().split(/\s+/);
      return words.some(w => w.length > 3 && lower.includes(w));
    });

    if (!target) {
      // Default to first scheduled item if context implies next meeting
      if (lower.includes('next meeting') || lower.includes('first meeting')) {
        target = currentSchedule.find(s => s.status === 'scheduled');
      }
    }

    // Extract new time (e.g. "3:00 pm", "4 pm", "11:30 am", "15:00", "2 o'clock")
    const timeMatch = command.match(/(\d{1,2}(:\d{2})?\s*(am|pm|a\.m\.|p\.m\.)|\d{1,2}\s*o'clock|\d{1,2}:\d{2})/i);
    let extractedTime = timeMatch ? timeMatch[0].toUpperCase() : '';
    if (extractedTime && !extractedTime.includes('AM') && !extractedTime.includes('PM')) {
      const hour = parseInt(extractedTime.split(':')[0], 10);
      if (hour >= 1 && hour <= 6) extractedTime += ' PM';
      else if (hour >= 7 && hour <= 11) extractedTime += ' AM';
    }

    if (target && extractedTime) {
      return {
        action: 'reschedule',
        targetItem: target,
        newTime: extractedTime,
        responseMessage: `Very well, sir. I have rescheduled "${target.title}" to ${extractedTime}. All participants and itinerary manifests have been updated.`
      };
    } else if (target && !extractedTime) {
      return {
        action: 'unknown',
        responseMessage: `I located "${target.title}", sir, but could not discern the target time. Please specify the new time, e.g. "3:00 PM".`
      };
    } else {
      return {
        action: 'unknown',
        responseMessage: `I could not locate the exact appointment on today's docket, sir. Please specify the meeting title and target time.`
      };
    }
  }

  // 4. Cancel Command
  if (lower.includes('cancel') || lower.includes('remove meeting') || lower.includes('drop')) {
    const target = currentSchedule.find(item => {
      const words = item.title.toLowerCase().split(/\s+/);
      return words.some(w => w.length > 3 && lower.includes(w));
    });

    if (target) {
      return {
        action: 'cancel',
        targetItem: target,
        responseMessage: `Appointment "${target.title}" has been cancelled from your schedule, sir.`
      };
    }
  }

  return {
    action: 'unknown',
    responseMessage: `Command received, sir. I can manage meetings, alert you of travel itineraries, or reschedule appointments upon your word.`
  };
}

interface JarvisScheduleModuleProps {
  schedule: ScheduleItem[];
  tourBookings: TourBooking[];
  onUpdateSchedule: (newSchedule: ScheduleItem[]) => void;
  onVoiceNotify: (message: string) => void;
}

export const JarvisScheduleModule: React.FC<JarvisScheduleModuleProps> = ({
  schedule,
  tourBookings,
  onUpdateSchedule,
  onVoiceNotify,
}) => {
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [newTimeInput, setNewTimeInput] = useState('');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('10:00 AM');
  const [newType, setNewType] = useState<ScheduleItem['type']>('meeting');
  const [newLocation, setNewLocation] = useState('Executive Suite');

  // Merged live itinerary alerts from tourBookings
  const liveItineraryAlerts = useMemo(() => {
    return tourBookings
      .filter(b => b.status === 'confirmed' || b.status === 'in-progress')
      .slice(0, 3)
      .map(b => ({
        id: `tour-alert-${b.id}`,
        title: `Tour Departure: ${b.tourPackageName}`,
        bookingNumber: b.bookingNumber,
        guest: b.customerName,
        pax: b.totalPax,
        driver: b.assignedDriver || 'Assigned Chauffeur',
        vehicle: b.assignedVehicle || 'Luxury Tourist Van',
        status: b.status,
      }));
  }, [tourBookings]);

  const handleQuickReschedule = (item: ScheduleItem, targetTime: string) => {
    const updated = schedule.map(s => {
      if (s.id === item.id) {
        return {
          ...s,
          time: targetTime,
          status: 'rescheduled' as const,
        };
      }
      return s;
    });

    onUpdateSchedule(updated);
    saveStoredSchedule(updated);
    setEditingItemId(null);
    onVoiceNotify(`Rescheduled ${item.title} to ${targetTime}, sir.`);
  };

  const handleCancelItem = (item: ScheduleItem) => {
    const updated = schedule.map(s => {
      if (s.id === item.id) {
        return { ...s, status: 'cancelled' as const };
      }
      return s;
    });
    onUpdateSchedule(updated);
    saveStoredSchedule(updated);
    onVoiceNotify(`Cancelled ${item.title}, sir.`);
  };

  const handleAddNewItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newItem: ScheduleItem = {
      id: `sch-${Date.now()}`,
      title: newTitle.trim(),
      time: newTime,
      date: new Date().toISOString().split('T')[0],
      type: newType,
      location: newLocation,
      status: 'scheduled',
      attendees: ['Sir']
    };

    const updated = [...schedule, newItem];
    onUpdateSchedule(updated);
    saveStoredSchedule(updated);
    setIsAddingNew(false);
    setNewTitle('');
    onVoiceNotify(`Added ${newItem.title} for ${newTime} to your schedule, sir.`);
  };

  return (
    <div className="space-y-5 font-mono text-cyan-50">
      
      {/* Top Banner HUD */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/90 border border-cyan-800/80 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-950 border border-cyan-500/50 flex items-center justify-center text-cyan-400">
            <Calendar className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
              <span>Daily Schedule & Itinerary Command</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/40 text-[10px] text-cyan-400">
                {schedule.filter(s => s.status !== 'cancelled').length} Active
              </span>
            </h3>
            <p className="text-[11px] text-cyan-500">
              Synchronized meeting docket · Travel dispatch alerts · Voice-controlled rescheduling
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsAddingNew(!isAddingNew)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition-all shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isAddingNew ? 'Close Form' : 'Add Appointment'}</span>
        </button>
      </div>

      {/* TRAVEL ITINERARY ALERTS STRIP (Iron Man HUD Style) */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-900/80 to-cyan-950/40 border border-amber-500/50 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-amber-500/30">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider">
            <BellRing className="w-4 h-4 text-amber-400 animate-bounce" />
            <span>Priority Travel Itinerary & Chauffeur Alerts</span>
          </div>
          <span className="text-[10px] text-amber-400/80 font-mono">LIVE DISPATCH</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {liveItineraryAlerts.map(alert => (
            <div 
              key={alert.id}
              className="p-3 rounded-xl bg-slate-950/80 border border-amber-500/30 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[11px] text-amber-200 font-bold">
                <span className="truncate">{alert.title}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-600/40">
                  {alert.bookingNumber}
                </span>
              </div>
              <div className="text-[10px] text-cyan-400 flex items-center gap-1">
                <Users className="w-3 h-3 text-cyan-500" />
                <span>Guest: {alert.guest} ({alert.pax} Pax)</span>
              </div>
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Car className="w-3 h-3 text-amber-400" />
                <span>Chauffeur: {alert.driver}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add New Appointment Inline Form */}
      {isAddingNew && (
        <form onSubmit={handleAddNewItem} className="p-4 rounded-2xl bg-slate-900 border border-cyan-500/40 space-y-3 animate-in fade-in">
          <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
            Schedule New Engagement For Sir
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[10px] uppercase text-cyan-500 block mb-1">Title</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="e.g. Chauffeur Briefing / Client Meeting"
                className="w-full bg-slate-950 border border-cyan-800 rounded-lg p-2 text-cyan-200 focus:outline-hidden focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase text-cyan-500 block mb-1">Time</label>
              <input
                type="text"
                required
                value={newTime}
                onChange={e => setNewTime(e.target.value)}
                placeholder="e.g. 03:30 PM"
                className="w-full bg-slate-950 border border-cyan-800 rounded-lg p-2 text-cyan-200 focus:outline-hidden focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase text-cyan-500 block mb-1">Type</label>
              <select
                value={newType}
                onChange={e => setNewType(e.target.value as any)}
                className="w-full bg-slate-950 border border-cyan-800 rounded-lg p-2 text-cyan-200 focus:outline-hidden focus:border-cyan-400"
              >
                <option value="meeting">Business Meeting</option>
                <option value="travel_itinerary">Travel Itinerary / Tour</option>
                <option value="client_consultation">Client Consultation</option>
                <option value="financial_review">Financial Review</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase text-cyan-500 block mb-1">Location</label>
              <input
                type="text"
                value={newLocation}
                onChange={e => setNewLocation(e.target.value)}
                placeholder="e.g. Executive Office / Airport"
                className="w-full bg-slate-950 border border-cyan-800 rounded-lg p-2 text-cyan-200 focus:outline-hidden focus:border-cyan-400"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddingNew(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
            >
              Confirm Appointment
            </button>
          </div>
        </form>
      )}

      {/* Schedule Items List */}
      <div className="space-y-3">
        {schedule.map(item => {
          const isCancelled = item.status === 'cancelled';
          const isRescheduled = item.status === 'rescheduled';

          return (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition-all ${
                isCancelled 
                  ? 'bg-slate-950/40 border-slate-800 opacity-50' 
                  : item.type === 'travel_itinerary'
                  ? 'bg-slate-900/90 border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.15)]'
                  : 'bg-slate-900/80 border-cyan-900/70'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    item.type === 'travel_itinerary'
                      ? 'bg-amber-950 text-amber-400 border border-amber-500/40'
                      : 'bg-cyan-950 text-cyan-400 border border-cyan-500/40'
                  }`}>
                    {item.type === 'travel_itinerary' ? <Compass className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className={`text-xs font-bold ${isCancelled ? 'line-through text-slate-500' : 'text-cyan-200'}`}>
                        {item.title}
                      </h4>
                      {isRescheduled && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-600/40 text-[9px] font-bold">
                          RESCHEDULED
                        </span>
                      )}
                      {item.bookingNumber && (
                        <span className="px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-600/40 text-[9px] font-mono">
                          {item.bookingNumber}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-cyan-400/80 mt-1">
                      <span className="flex items-center gap-1 font-bold text-cyan-300">
                        <Clock className="w-3 h-3 text-cyan-500" />
                        <span>{item.time}</span>
                      </span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        <span>{item.location}</span>
                      </span>
                      {item.attendees && (
                        <span className="flex items-center gap-1 text-slate-400">
                          <Users className="w-3 h-3 text-slate-500" />
                          <span>{item.attendees.join(', ')}</span>
                        </span>
                      )}
                    </div>

                    {item.notes && (
                      <p className="text-[10px] text-cyan-600 mt-1 italic">
                        "{item.notes}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Reschedule Action Buttons */}
                {!isCancelled && (
                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    {editingItemId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newTimeInput}
                          onChange={e => setNewTimeInput(e.target.value)}
                          placeholder="e.g. 03:00 PM"
                          className="w-24 bg-slate-950 border border-cyan-400 rounded-lg px-2 py-1 text-[11px] text-cyan-200 focus:outline-hidden"
                        />
                        <button
                          onClick={() => handleQuickReschedule(item, newTimeInput || '03:00 PM')}
                          className="px-2 py-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-[10px]"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingItemId(null)}
                          className="px-2 py-1 bg-slate-800 text-slate-400 rounded-lg text-[10px]"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setEditingItemId(item.id);
                            setNewTimeInput(item.time);
                          }}
                          className="px-2.5 py-1 bg-slate-950 hover:bg-cyan-950 border border-cyan-800/80 text-cyan-300 text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                          title="Reschedule via UI"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Reschedule</span>
                        </button>
                        <button
                          onClick={() => handleCancelItem(item)}
                          className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                          title="Cancel meeting"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
