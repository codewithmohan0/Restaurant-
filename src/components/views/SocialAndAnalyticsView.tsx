import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarEntry, IntegrationStatus, PosterDesign, RestaurantProfile } from '../../types/platform';

interface SocialAccountsViewProps {
  restaurant: RestaurantProfile;
  integrationStatus: IntegrationStatus | null;
}

export function SocialAccountsView({ restaurant, integrationStatus }: SocialAccountsViewProps) {
  const [message, setMessage] = useState<{ platform: string; text: string } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  async function handleConnect(platform: 'instagram' | 'facebook') {
    setLoading(platform);
    setMessage(null);
    try {
      const res = await fetch('/api/social/connect/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, restaurantId: restaurant.restaurantId }),
      });
      const json = await res.json();
      if (!res.ok || !json.configured) {
        setMessage({
          platform,
          text: json.message || 'Meta OAuth configuration is required before connecting live accounts.',
        });
        return;
      }
      setMessage({
        platform,
        text: `OAuth authorization URL prepared for ${platform}. Open Meta dialog in a top-level browser tab to complete consent.`,
      });
    } catch {
      setMessage({ platform, text: 'Could not reach the server to initialize OAuth.' });
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Social Accounts</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Official Meta Graph API OAuth connections for Instagram Business accounts and Facebook Pages.
        </p>
      </div>

      <div className="rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/20 p-5 text-sm text-amber-900 dark:text-amber-200">
        <p className="font-semibold">
          {integrationStatus?.meta.configured
            ? 'Meta App credentials detected on the server.'
            : 'Configuration required for live publishing'}
        </p>
        <p className="text-xs mt-1 leading-relaxed">
          {integrationStatus?.meta.configured
            ? 'Complete OAuth consent below to authorize Instagram Business or Facebook Page publishing.'
            : 'To connect real accounts and auto-publish approved posts, configure META_APP_ID, META_APP_SECRET, and META_REDIRECT_URI in Settings > Secrets. Tokens are never exposed to the browser.'}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {[
          {
            id: 'instagram' as const,
            name: 'Instagram Business',
            handle: restaurant.instagramHandle || 'Not connected',
            note: 'Requires an Instagram professional account linked to a Facebook Page.',
          },
          {
            id: 'facebook' as const,
            name: 'Facebook Page',
            handle: restaurant.facebookPage || 'Not connected',
            note: 'Publishes approved feed posts and scheduled campaigns via Meta Pages API.',
          },
        ].map((acct) => (
          <div key={acct.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">{acct.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{acct.handle}</p>
              </div>
              <span className="text-xs font-mono text-slate-500">Not Connected</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{acct.note}</p>
            <button
              onClick={() => handleConnect(acct.id)}
              disabled={loading === acct.id}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white"
            >
              {loading === acct.id ? 'Checking OAuth config...' : `Connect ${acct.name}`}
            </button>
            {message?.platform === acct.id ? (
              <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#0B0E14] p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                {message.text}
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

interface AnalyticsViewProps {
  designs: PosterDesign[];
  calendarEntries: CalendarEntry[];
  connectedSocialCount: number;
}

export function AnalyticsView({ designs, calendarEntries, connectedSocialCount }: AnalyticsViewProps) {
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');

  const statusCounts = [
    { name: 'Draft', count: designs.filter((d) => d.status === 'draft').length + calendarEntries.filter((c) => c.status === 'draft').length },
    { name: 'Approval', count: designs.filter((d) => d.status === 'waiting_approval').length + calendarEntries.filter((c) => c.status === 'waiting_approval').length },
    { name: 'Approved', count: designs.filter((d) => d.status === 'approved').length + calendarEntries.filter((c) => c.status === 'approved').length },
    { name: 'Scheduled', count: designs.filter((d) => d.status === 'scheduled').length + calendarEntries.filter((c) => c.status === 'scheduled').length },
    { name: 'Published', count: designs.filter((d) => d.status === 'published').length + calendarEntries.filter((c) => c.status === 'published').length },
  ];

  const publishedTotal = designs.filter((d) => d.status === 'published').length;
  const failedTotal = designs.filter((d) => d.status === 'failed').length;
  const successRate = publishedTotal + failedTotal > 0 ? Math.round((publishedTotal / (publishedTotal + failedTotal)) * 100) : 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Analytics &amp; Reporting</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Actual workspace output metrics. External Instagram/Facebook engagement numbers remain blank until live APIs are connected.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
          {(['7d', '30d', '90d'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                range === r ? 'bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Last {r.replace('d', ' days')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {[
          { label: 'Posters generated', value: designs.length },
          { label: 'Calendar entries', value: calendarEntries.length },
          { label: 'Publishing success rate', value: `${successRate}%` },
          { label: 'Connected accounts', value: connectedSocialCount },
        ].map((k) => (
          <div key={k.label} className="bg-white dark:bg-[#121620] p-5">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6">
        <h2 className="font-display text-base font-semibold mb-4">Content Workflow Breakdown ({range})</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusCounts}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 text-sm text-slate-600 dark:text-slate-400">
        <p className="font-semibold text-slate-900 dark:text-white">External social engagement metrics</p>
        <p className="mt-1">
          Reach, likes, saves, and follower growth will appear automatically once Meta Graph API OAuth is configured and connected. No simulated engagement figures are shown.
        </p>
      </div>
    </div>
  );
}
