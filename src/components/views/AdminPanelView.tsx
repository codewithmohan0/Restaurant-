import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { IMAGES, TEMPLATE_CATEGORIES } from '../../data/catalog';
import { IntegrationStatus, PosterDesign, RestaurantProfile, TemplateItem } from '../../types/platform';

interface AdminPanelViewProps {
  isAdminAuthorized: boolean;
  isDemoMode: boolean;
  restaurant: RestaurantProfile;
  designs: PosterDesign[];
  templates: TemplateItem[];
  integrationStatus: IntegrationStatus | null;
  onAddTemplate: (tpl: TemplateItem) => void;
  onToggleTemplate: (templateId: string) => void;
  onDeleteTemplate: (templateId: string) => void;
}

export function AdminPanelView({
  isAdminAuthorized,
  isDemoMode,
  restaurant,
  designs,
  templates,
  integrationStatus,
  onAddTemplate,
  onToggleTemplate,
  onDeleteTemplate,
}: AdminPanelViewProps) {
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] = useState<string>(TEMPLATE_CATEGORIES[0]);
  const [tplPremium, setTplPremium] = useState(false);

  if (!isAdminAuthorized && !isDemoMode) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-10 text-center">
        <h1 className="font-display text-xl font-bold">Administrator Access Required</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
          This area is protected by verified role checks and is only accessible to authorized platform administrators.
        </p>
      </div>
    );
  }

  function handleCreateTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tplName.trim()) return;
    onAddTemplate({
      templateId: `tpl-${Date.now()}`,
      name: tplName.trim(),
      category: tplCategory,
      format: 'ig_square',
      style: 'full-bleed',
      isPremium: tplPremium,
      active: true,
      defaultImage: IMAGES.heroDining,
      defaultHeadline: tplName.trim(),
      defaultSubheadline: 'Freshly prepared daily with authentic spices.',
      defaultOffer: '',
      defaultCta: 'Reserve Table',
      primaryColor: '#0F172A',
      accentColor: '#1E40AF',
    });
    setTplName('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Administrator Panel</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {isDemoMode
              ? 'Viewing admin interface in Demo Workspace preview. Production actions require verified admin authentication.'
              : 'Verified platform administrator session.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="bg-white dark:bg-[#121620] p-5">
          <p className="text-xs text-slate-500">Active workspace tenant</p>
          <p className="mt-2 font-mono text-lg font-bold">{restaurant.restaurantId}</p>
        </div>
        <div className="bg-white dark:bg-[#121620] p-5">
          <p className="text-xs text-slate-500">Published templates</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{templates.filter((t) => t.active).length}</p>
        </div>
        <div className="bg-white dark:bg-[#121620] p-5">
          <p className="text-xs text-slate-500">Saved designs (current)</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{designs.length}</p>
        </div>
        <div className="bg-white dark:bg-[#121620] p-5">
          <p className="text-xs text-slate-500">Gemini API status</p>
          <p className="mt-2 text-sm font-semibold">
            {integrationStatus?.gemini.configured ? 'Configured' : 'Needs Key'}
          </p>
        </div>
      </div>

      {/* Integration Monitor */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6">
        <h2 className="font-display text-base font-semibold mb-3">Platform Integrations (Secrets Hidden)</h2>
        <div className="grid md:grid-cols-3 gap-4 text-xs">
          {[integrationStatus?.gemini, integrationStatus?.meta, integrationStatus?.stripe].filter(Boolean).map((item) => (
            <div key={item!.label} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14]">
              <p className="font-semibold">{item!.label}</p>
              <p className={`mt-1 ${item!.configured ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {item!.configured ? 'Environment configured' : 'Configuration required'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Template Management */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 space-y-5">
        <h2 className="font-display text-base font-semibold">Template Catalog Management</h2>
        <form onSubmit={handleCreateTemplate} className="flex flex-wrap items-center gap-3">
          <input
            value={tplName}
            onChange={(e) => setTplName(e.target.value)}
            placeholder="New template name"
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14] flex-1 min-w-[200px]"
          />
          <select
            value={tplCategory}
            onChange={(e) => setTplCategory(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
          >
            {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={tplPremium} onChange={(e) => setTplPremium(e.target.checked)} />
            Premium
          </label>
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white">
            <Plus className="w-3.5 h-3.5" />
            Add Template
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="text-left py-2 font-medium">Template</th>
                <th className="text-left py-2 font-medium">Category</th>
                <th className="text-left py-2 font-medium">Tier</th>
                <th className="text-left py-2 font-medium">Status</th>
                <th className="text-right py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {templates.map((tpl) => (
                <tr key={tpl.templateId}>
                  <td className="py-2.5 font-medium">{tpl.name}</td>
                  <td className="py-2.5 text-slate-500">{tpl.category}</td>
                  <td className="py-2.5">{tpl.isPremium ? 'Premium' : 'Standard'}</td>
                  <td className="py-2.5">{tpl.active ? 'Published' : 'Hidden'}</td>
                  <td className="py-2.5 text-right space-x-3">
                    <button onClick={() => onToggleTemplate(tpl.templateId)} className="text-blue-700 dark:text-blue-400 hover:underline">
                      {tpl.active ? 'Hide' : 'Publish'}
                    </button>
                    <button onClick={() => onDeleteTemplate(tpl.templateId)} className="text-rose-600 hover:underline">
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
