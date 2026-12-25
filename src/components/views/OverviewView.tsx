import { ArrowUpRight, Check, X } from 'lucide-react';
import { STATUS_META, UI_LABELS } from '../../data/catalog';
import {
  ActivityLogEntry,
  AppLanguage,
  CampaignRecord,
  DashboardTab,
  PosterDesign,
  RestaurantProfile,
} from '../../types/platform';
import { PosterPreview } from '../PosterPreview';

interface OverviewViewProps {
  language: AppLanguage;
  restaurant: RestaurantProfile;
  designs: PosterDesign[];
  campaigns: CampaignRecord[];
  logs: ActivityLogEntry[];
  aiUsedCount: number;
  connectedSocialCount: number;
  onNavigate: (tab: DashboardTab) => void;
  onUpdateDesignStatus: (designId: string, status: PosterDesign['status']) => void;
  onEditDesign: (design: PosterDesign) => void;
}

export function OverviewView({
  language,
  restaurant,
  designs,
  campaigns,
  logs,
  aiUsedCount,
  connectedSocialCount,
  onNavigate,
  onUpdateDesignStatus,
  onEditDesign,
}: OverviewViewProps) {
  const t = UI_LABELS[language];
  const pendingApprovals = designs.filter((d) => d.status === 'waiting_approval');
  const scheduledCount = designs.filter((d) => d.status === 'scheduled').length;
  const publishedCount = designs.filter((d) => d.status === 'published').length;
  const activeCampaignsCount = campaigns.filter((c) => c.status === 'active' || c.status === 'approved').length;

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          {restaurant.logoUrl ? (
            <img
              src={restaurant.logoUrl}
              alt={restaurant.name}
              className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-800 shrink-0"
            />
          ) : (
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-white text-lg shrink-0"
              style={{ backgroundColor: restaurant.accentColor || '#1E40AF' }}
            >
              {restaurant.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.welcome} · <span className="font-mono">{restaurant.restaurantId}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {restaurant.name}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('posters')}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors whitespace-nowrap"
          >
            {t.createPoster}
          </button>
          <button
            onClick={() => onNavigate('studio')}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {t.generateCaption}
          </button>
        </div>
      </div>

      {/* KPI Strip (clean hairline grid, single elevation) */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {[
          { label: 'Generated posters', value: designs.length, tab: 'posters' as DashboardTab },
          { label: 'Published posts', value: publishedCount, tab: 'published' as DashboardTab },
          { label: 'Scheduled posts', value: scheduledCount, tab: 'scheduled' as DashboardTab },
          { label: 'Pending approvals', value: pendingApprovals.length, tab: 'scheduled' as DashboardTab },
          { label: 'Active campaigns', value: activeCampaignsCount, tab: 'campaigns' as DashboardTab },
          { label: 'Social accounts', value: connectedSocialCount, tab: 'social' as DashboardTab },
        ].map((stat) => (
          <button
            key={stat.label}
            onClick={() => onNavigate(stat.tab)}
            className="bg-white dark:bg-[#121620] p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {stat.value}
            </p>
          </button>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Create Poster', tab: 'posters' as DashboardTab },
          { label: 'Generate Caption', tab: 'studio' as DashboardTab },
          { label: 'Create Campaign', tab: 'campaigns' as DashboardTab },
          { label: 'Monthly Calendar', tab: 'calendar' as DashboardTab },
          { label: 'Upload Images', tab: 'library' as DashboardTab },
          { label: 'Connect Social', tab: 'social' as DashboardTab },
        ].map((action) => (
          <button
            key={action.label}
            onClick={() => onNavigate(action.tab)}
            className="px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] hover:border-blue-600/50 dark:hover:border-blue-500/50 text-sm font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2 transition-colors"
          >
            <span className="truncate">{action.label}</span>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-400" />
          </button>
        ))}
      </div>

      {/* Main Split: Approval Queue & Usage/Logs */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-lg font-semibold">Pending Approval Queue</h2>
            <button
              onClick={() => onNavigate('scheduled')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              View all posts
            </button>
          </div>

          {pendingApprovals.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                All caught up. No drafts are waiting for approval.
              </p>
              <button
                onClick={() => onNavigate('posters')}
                className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Create new poster draft
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingApprovals.map((design) => (
                <div key={design.designId} className="py-4 flex flex-col sm:flex-row sm:items-center gap-4">
                  <button
                    onClick={() => onEditDesign(design)}
                    className="w-24 shrink-0"
                  >
                    <PosterPreview design={design} restaurantName={restaurant.name} compact />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{design.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {design.platform.toUpperCase()} · {design.language.toUpperCase()} · {STATUS_META[design.status]?.label}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">
                      {design.caption}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onUpdateDesignStatus(design.designId, 'approved')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button
                      onClick={() => onUpdateDesignStatus(design.designId, 'rejected')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Monthly Usage */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Monthly Usage</h2>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {aiUsedCount} / 120 AI runs
              </span>
            </div>
            <div className="mt-4 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-700 dark:bg-blue-500 rounded-full transition-all"
                style={{ width: `${Math.min(100, (aiUsedCount / 120) * 100)}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Brand memory profile: {restaurant.cuisineType} in {restaurant.city}, {restaurant.country}.
            </p>
          </div>

          {/* Recent Activity */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6">
            <h2 className="font-display text-lg font-semibold pb-3 border-b border-slate-200 dark:border-slate-800">
              Recent Activity
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.slice(0, 5).map((log) => (
                <div key={log.logId} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{log.action}</p>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {new Date(log.createdAtIso).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{log.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
