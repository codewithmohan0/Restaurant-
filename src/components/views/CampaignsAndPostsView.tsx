import { useState } from 'react';
import { Check, Clock, Download, Trash2, X } from 'lucide-react';
import { STATUS_META } from '../../data/catalog';
import { CampaignRecord, ContentStatus, PosterDesign, RestaurantProfile } from '../../types/platform';
import { exportPosterAsPng } from '../../utils/posterCanvas';
import { PosterPreview } from '../PosterPreview';

interface CampaignsViewProps {
  campaigns: CampaignRecord[];
  onUpdateStatus: (campaignId: string, status: CampaignRecord['status']) => void;
  onGoToStudio: () => void;
}

export function CampaignsView({ campaigns, onUpdateStatus, onGoToStudio }: CampaignsViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Review and approve multi-post seasonal promotions, discounts, and launches.
          </p>
        </div>
        <button
          onClick={onGoToStudio}
          className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
        >
          Generate Campaign
        </button>
      </div>

      {campaigns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
          No campaigns yet. Use AI Marketing Studio to create your first campaign.
        </div>
      ) : (
        <div className="space-y-4">
          {campaigns.map((camp) => (
            <div key={camp.campaignId} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-lg font-bold">{camp.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {camp.type} · {camp.language.toUpperCase()} · {camp.postCount} posts ·{' '}
                    <span className={STATUS_META[camp.status]?.className || ''}>{STATUS_META[camp.status]?.label}</span>
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{camp.objective}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {camp.status !== 'active' && camp.status !== 'approved' ? (
                    <button
                      onClick={() => onUpdateStatus(camp.campaignId, 'approved')}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white"
                    >
                      Approve Campaign
                    </button>
                  ) : (
                    <button
                      onClick={() => onUpdateStatus(camp.campaignId, 'completed')}
                      className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
              {camp.posts.length > 0 ? (
                <div className="mt-4 grid md:grid-cols-2 gap-3">
                  {camp.posts.map((p, idx) => (
                    <div key={idx} className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800">
                      <p className="font-mono text-[11px] text-blue-700 dark:text-blue-400">
                        Day +{p.dayOffset} · {p.platform.toUpperCase()}
                      </p>
                      <p className="text-sm font-semibold mt-1">{p.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{p.caption}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface PostsQueueViewProps {
  mode: 'scheduled' | 'published';
  restaurant: RestaurantProfile;
  designs: PosterDesign[];
  onUpdateStatus: (designId: string, status: ContentStatus, scheduledAt?: string) => void;
  onEditDesign: (design: PosterDesign) => void;
  onDeleteDesign: (designId: string) => void;
}

export function PostsQueueView({
  mode,
  restaurant,
  designs,
  onUpdateStatus,
  onEditDesign,
  onDeleteDesign,
}: PostsQueueViewProps) {
  const [filter, setFilter] = useState<string>('all');
  const [scheduleDate, setScheduleDate] = useState('2026-12-29T18:00');

  const items = designs.filter((d) => {
    if (mode === 'published') return d.status === 'published' || d.status === 'failed';
    if (filter !== 'all') return d.status === filter;
    return d.status !== 'published';
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {mode === 'published' ? 'Published Posts' : 'Approval & Scheduled Posts'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {mode === 'published'
              ? 'History of completed posts. Live automatic social posting requires Meta OAuth configuration.'
              : 'Every draft requires explicit approval before scheduling or publishing.'}
          </p>
        </div>

        {mode === 'scheduled' ? (
          <div className="flex items-center gap-2 overflow-x-auto">
            {['all', 'draft', 'waiting_approval', 'approved', 'scheduled', 'rejected'].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                  filter === s ? 'bg-blue-700 text-white' : 'bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800'
                }`}
              >
                {s === 'all' ? 'All Queue' : STATUS_META[s]?.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
          No posts found in this view.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((design) => (
            <div
              key={design.designId}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-5 flex flex-col md:flex-row gap-5"
            >
              <button onClick={() => onEditDesign(design)} className="w-36 shrink-0 self-start">
                <PosterPreview design={design} restaurantName={restaurant.name} compact />
              </button>
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display font-semibold text-base">{design.title}</h2>
                  <span className={`text-xs font-semibold ${STATUS_META[design.status]?.className || ''}`}>
                    {STATUS_META[design.status]?.label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono">
                  {design.platform.toUpperCase()} · {design.language.toUpperCase()}
                  {design.scheduledAt ? ` · Scheduled ${design.scheduledAt.replace('T', ' ')}` : ''}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">{design.caption}</p>
                <p className="text-xs text-slate-500">{design.hashtags}</p>

                <div className="pt-3 flex flex-wrap items-center gap-2">
                  {mode === 'scheduled' && (design.status === 'draft' || design.status === 'waiting_approval') ? (
                    <>
                      <button
                        onClick={() => onUpdateStatus(design.designId, 'approved')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => onUpdateStatus(design.designId, 'rejected')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  ) : null}

                  {mode === 'scheduled' && design.status === 'approved' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="datetime-local"
                        value={scheduleDate}
                        onChange={(e) => setScheduleDate(e.target.value)}
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                      />
                      <button
                        onClick={() => onUpdateStatus(design.designId, 'scheduled', scheduleDate)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        Schedule Post
                      </button>
                    </div>
                  ) : null}

                  <button
                    onClick={() => exportPosterAsPng(design, restaurant.name, restaurant.logoUrl)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PNG
                  </button>
                  <button
                    onClick={() => onDeleteDesign(design.designId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:underline ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
