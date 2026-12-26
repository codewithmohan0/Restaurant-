import { useState } from 'react';
import { Calendar as CalendarIcon, Check, Loader2, Trash2 } from 'lucide-react';
import { STATUS_META } from '../../data/catalog';
import { AppLanguage, CalendarEntry, ContentStatus, MenuItem, RestaurantProfile } from '../../types/platform';

interface CalendarViewProps {
  restaurant: RestaurantProfile;
  menuItems: MenuItem[];
  entries: CalendarEntry[];
  language: AppLanguage;
  onReplaceEntries: (entries: CalendarEntry[]) => void | Promise<void>;
  onUpdateStatus: (entryId: string, status: ContentStatus) => void;
  onDeleteEntry: (entryId: string) => void;
  onIncrementAiUsage: () => void;
  onLog: (action: string, detail: string) => void;
}

export function CalendarView({
  restaurant,
  menuItems,
  entries,
  language,
  onReplaceEntries,
  onUpdateStatus,
  onDeleteEntry,
  onIncrementAiUsage,
  onLog,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [includeJapanHolidays, setIncludeJapanHolidays] = useState(true);
  const [includeNepaliFestivals, setIncludeNepaliFestivals] = useState(true);
  const [includeIndianFestivals, setIncludeIndianFestivals] = useState(false);
  const [focusNote, setFocusNote] = useState('');
  const [cadence, setCadence] = useState(3);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [weekStart, setWeekStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = entries
    .filter((e) => (statusFilter === 'all' ? true : e.status === statusFilter))
    .sort((a, b) => a.date.localeCompare(b.date));

  async function handleGenerateCalendar() {
    setGenerating(true);
    setError('');
    try {
      const res = await fetch('/api/ai/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: {
            restaurantId: restaurant.restaurantId,
            name: restaurant.name,
            cuisineType: restaurant.cuisineType,
            city: restaurant.city,
            country: restaurant.country,
            address: restaurant.address,
            openingHours: restaurant.openingHours,
            phone: restaurant.phone,
            description: restaurant.description,
            brandPersonality: restaurant.brandPersonality,
            designPreference: restaurant.designPreference,
            primaryColor: restaurant.primaryColor,
            menuItems: menuItems.map((m) => ({
              name: m.name,
              price: m.price,
              currency: m.currency,
              description: m.description,
            })),
          },
          month,
          language,
          includeJapanHolidays,
          includeNepaliFestivals,
          includeIndianFestivals,
          postsPerWeek: cadence,
          focusNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Calendar generation failed');
      const generated: CalendarEntry[] = (json.data.entries || []).map((item: {
        day: number;
        title: string;
        pillar: string;
        platform: string;
        occasion: string;
        captionDraft: string;
      }, idx: number) => ({
        entryId: `cal-${Date.now()}-${idx}`,
        restaurantId: restaurant.restaurantId,
        ownerId: restaurant.ownerId,
        date: `${month}-${String(Math.max(1, Math.min(new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate(), item.day || idx + 1))).padStart(2, '0')}`,
        title: item.title,
        pillar: item.pillar,
        platform: item.platform === 'facebook' || item.platform === 'both' ? item.platform : 'instagram',
        occasion: item.occasion || '',
        captionDraft: item.captionDraft,
        status: 'waiting_approval',
      }));
      await onReplaceEntries([...entries.filter(e => !e.date.startsWith(month)), ...generated]);
      onIncrementAiUsage();
      onLog('Monthly Calendar Generated', `Created ${generated.length} planned entries for ${month}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate calendar.');
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Content Calendar</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Generate weekly restaurant posts and festival promotions. Review every draft before scheduling.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
          {(['month', 'week', 'day'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md capitalize ${
                viewMode === m ? 'bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* AI Generator Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-5 space-y-4">
        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Target month</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            />
          </div>
          <div className="md:col-span-6">
            <label className="block text-[11px] font-medium text-slate-500 mb-1">Optional focus</label>
            <input
              value={focusNote}
              onChange={(e) => setFocusNote(e.target.value)}
              placeholder="e.g., Focus on weekday lunch thali and weekend biryani bookings"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            />
          </div>
          <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-3">
            <button
              onClick={handleGenerateCalendar}
              disabled={generating}
              className="w-full md:w-auto px-5 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white inline-flex items-center justify-center gap-2"
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarIcon className="w-3.5 h-3.5" />}
              {generating ? 'Generating plan...' : 'Generate Monthly Plan'}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
          <label className="flex items-center gap-2">Posts per week<select value={cadence} onChange={(e) => setCadence(Number(e.target.value))} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]">{[1,2,3,4,5,6,7].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={includeJapanHolidays} onChange={(e) => setIncludeJapanHolidays(e.target.checked)} />
            Japanese holidays
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={includeNepaliFestivals} onChange={(e) => setIncludeNepaliFestivals(e.target.checked)} />
            Nepali festivals
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={includeIndianFestivals} onChange={(e) => setIncludeIndianFestivals(e.target.checked)} />
            Indian festivals
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="ml-auto px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="waiting_approval">Waiting for Approval</option>
            <option value="approved">Approved</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs">Week starts <input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)} className="ml-2 rounded border p-1 bg-transparent" /></label>
          <button className="rounded-lg bg-emerald-700 text-white px-3 py-2 text-xs" onClick={async () => {
            const end = new Date(weekStart + 'T00:00:00Z'); end.setUTCDate(end.getUTCDate() + 7);
            const endDate = end.toISOString().slice(0, 10);
            const pending = entries.filter(e => e.date >= weekStart && e.date < endDate && (e.status === 'draft' || e.status === 'waiting_approval'));
            if (!pending.length) { setError('No pending posts in this week.'); return; }
            try { await onReplaceEntries(entries.map(e => pending.some(p => p.entryId === e.entryId) ? {...e, status: 'approved'} : e)); setError(''); }
            catch { setError('Could not approve the week.'); }
          }}>Approve entire week</button>
        </div>
        {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
      </div>

      {/* Entries */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
          No calendar entries match your filter. Generate a monthly plan above to populate your schedule.
        </div>
      ) : viewMode === 'month' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((entry) => (
            <div key={entry.entryId} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>{entry.date}</span>
                  <span className={STATUS_META[entry.status]?.className || ''}>{STATUS_META[entry.status]?.label}</span>
                </div>
                <h3 className="font-display font-semibold text-sm mt-2">{entry.title}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {entry.pillar} · {entry.platform.toUpperCase()}{entry.occasion ? ` · ${entry.occasion}` : ''}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-3">{entry.captionDraft}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => onUpdateStatus(entry.entryId, entry.status === 'approved' ? 'scheduled' : 'approved')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                >
                  <Check className="w-3.5 h-3.5" />
                  {entry.status === 'approved' ? 'Mark Scheduled' : 'Approve'}
                </button>
                <button onClick={() => onDeleteEntry(entry.entryId)} className="text-slate-400 hover:text-rose-600">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] divide-y divide-slate-100 dark:divide-slate-800">
          {(viewMode === 'day' ? filtered.slice(0, 1) : filtered.slice(0, 7)).map((entry) => (
            <div key={entry.entryId} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-slate-500">
                  {entry.date} · {entry.platform.toUpperCase()} · {STATUS_META[entry.status]?.label}
                </p>
                <h3 className="font-display font-semibold">{entry.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{entry.captionDraft}</p>
              </div>
              <button
                onClick={() => onUpdateStatus(entry.entryId, 'approved')}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 shrink-0"
              >
                Approve
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
