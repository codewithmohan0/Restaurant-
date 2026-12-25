import { useState } from 'react';
import { Copy, Search } from 'lucide-react';
import { TEMPLATE_CATEGORIES } from '../../data/catalog';
import { RestaurantProfile, TemplateItem } from '../../types/platform';
import { PosterPreview } from '../PosterPreview';

interface TemplatesViewProps {
  restaurant: RestaurantProfile;
  templates: TemplateItem[];
  onUseTemplate: (tpl: TemplateItem) => void;
  onDuplicateTemplate: (tpl: TemplateItem) => void;
}

export function TemplatesView({
  restaurant,
  templates,
  onUseTemplate,
  onDuplicateTemplate,
}: TemplatesViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [formatFilter, setFormatFilter] = useState<string>('All');

  const filtered = templates.filter((tpl) => {
    if (!tpl.active) return false;
    if (selectedCategory !== 'All' && tpl.category !== selectedCategory) return false;
    if (formatFilter !== 'All' && tpl.format !== formatFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return tpl.name.toLowerCase().includes(q) || tpl.category.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Template Library</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            20 restaurant marketing categories ready for one-click customization and AI copy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121620] w-52"
            />
          </div>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121620]"
          >
            <option value="All">All formats</option>
            <option value="ig_square">IG Square</option>
            <option value="ig_portrait">IG Portrait</option>
            <option value="ig_story">IG Story</option>
            <option value="fb_post">Facebook Post</option>
            <option value="fb_cover">Facebook Cover</option>
            <option value="a4_flyer">A4 Flyer</option>
            <option value="digital_ad">Digital Ad</option>
          </select>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {['All', ...TEMPLATE_CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat
                ? 'bg-blue-700 text-white'
                : 'bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
          No templates matched your filters.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((tpl) => (
            <div
              key={tpl.templateId}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] overflow-hidden flex flex-col"
            >
              <div className="p-3 bg-slate-50 dark:bg-[#0D1119]">
                <PosterPreview
                  design={{
                    format: 'ig_square',
                    layoutStyle: tpl.style,
                    headline: tpl.defaultHeadline,
                    subheadline: tpl.defaultSubheadline,
                    offerText: tpl.defaultOffer,
                    ctaText: tpl.defaultCta,
                    footerText: `${restaurant.city} · ${restaurant.phone}`,
                    imageUrl: tpl.defaultImage,
                    primaryColor: tpl.primaryColor,
                    accentColor: tpl.accentColor,
                    showLogo: true,
                    scrimOpacity: 0.72,
                  }}
                  restaurantName={restaurant.name}
                  compact
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">{tpl.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {tpl.category} · {tpl.isPremium ? 'Premium' : 'Standard'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onUseTemplate(tpl)}
                    className="flex-1 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    Customize
                  </button>
                  <button
                    onClick={() => onDuplicateTemplate(tpl)}
                    title="Duplicate template"
                    className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Copy className="w-3.5 h-3.5" />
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
