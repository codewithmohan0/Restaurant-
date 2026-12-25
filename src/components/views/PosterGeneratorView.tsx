import { useState } from 'react';
import { Download, Loader2, Save, Send } from 'lucide-react';
import { POSTER_FORMATS } from '../../data/catalog';
import {
  AppLanguage,
  AssetRecord,
  MenuItem,
  PosterDesign,
  PosterFormatId,
  PosterLayoutStyle,
  RestaurantProfile,
} from '../../types/platform';
import { exportPosterAsPng } from '../../utils/posterCanvas';
import { PosterPreview } from '../PosterPreview';

interface PosterGeneratorViewProps {
  restaurant: RestaurantProfile;
  menuItems: MenuItem[];
  assets: AssetRecord[];
  draft: PosterDesign;
  onChangeDraft: (next: PosterDesign) => void;
  onSaveDesign: (design: PosterDesign, submitForApproval: boolean) => void;
  onIncrementAiUsage: () => void;
  onLog: (action: string, detail: string) => void;
}

export function PosterGeneratorView({
  restaurant,
  menuItems,
  assets,
  draft,
  onChangeDraft,
  onSaveDesign,
  onIncrementAiUsage,
  onLog,
}: PosterGeneratorViewProps) {
  const [aiPrompt, setAiPrompt] = useState('');
  const [selectedDish, setSelectedDish] = useState('');
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [toast, setToast] = useState('');

  const imageAssets = assets.filter((a) => a.mimeType.startsWith('image/'));

  function update<K extends keyof PosterDesign>(key: K, value: PosterDesign[K]) {
    onChangeDraft({ ...draft, [key]: value, updatedAtIso: new Date().toISOString() });
  }

  async function handleGenerateWithAi(e: React.FormEvent) {
    e.preventDefault();
    if (!aiPrompt.trim() || generating) return;
    setGenerating(true);
    setError('');
    setWarnings([]);
    try {
      const res = await fetch('/api/ai/poster-copy', {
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
          prompt: aiPrompt.trim(),
          format: draft.format,
          language: draft.language,
          selectedDish: selectedDish || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Poster generation failed');
      const d = json.data;
      const dishObj = menuItems.find((m) => m.name === selectedDish);
      onChangeDraft({
        ...draft,
        title: d.headline || draft.title,
        headline: d.headline || draft.headline,
        subheadline: d.subheadline || draft.subheadline,
        offerText: typeof d.offerText === 'string' ? d.offerText : draft.offerText,
        ctaText: d.ctaText || draft.ctaText,
        caption: d.caption || draft.caption,
        hashtags: d.hashtags || draft.hashtags,
        imageUrl: dishObj?.imageUrl || draft.imageUrl,
        layoutStyle: (['full-bleed', 'editorial-split', 'framed-card', 'minimal-top', 'bold-bottom'].includes(d.suggestedLayout)
          ? d.suggestedLayout
          : draft.layoutStyle) as PosterLayoutStyle,
        footerText: [restaurant.address || restaurant.city, restaurant.openingHours].filter(Boolean).join(' · '),
        updatedAtIso: new Date().toISOString(),
      });
      setWarnings(d.warnings || []);
      onIncrementAiUsage();
      onLog('AI Poster Generated', `Generated "${d.headline}" (${draft.format}, ${draft.language.toUpperCase()}).`);
      setToast('Poster copy & layout updated with your brand memory.');
      setTimeout(() => setToast(''), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate poster.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownload() {
    setDownloading(true);
    setError('');
    try {
      await exportPosterAsPng(draft, restaurant.name, restaurant.logoUrl);
      onLog('Poster Downloaded', `Exported "${draft.title}" PNG.`);
      setToast('High-resolution PNG downloaded.');
      setTimeout(() => setToast(''), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export PNG.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Poster Generator</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Generate, edit, preview, and download full-resolution posters using your real food photography.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Exporting...' : 'Download PNG'}
          </button>
          <button
            onClick={() => {
              onSaveDesign(draft, false);
              setToast('Saved as draft.');
              setTimeout(() => setToast(''), 2000);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>
          <button
            onClick={() => {
              onSaveDesign(draft, true);
              setToast('Submitted to approval queue.');
              setTimeout(() => setToast(''), 2000);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Send className="w-3.5 h-3.5" />
            Send for Approval
          </button>
        </div>
      </div>

      {toast ? (
        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{toast}</p>
      ) : null}

      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="xl:col-span-5 space-y-5">
          {/* AI Prompt Card */}
          <form
            onSubmit={handleGenerateWithAi}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold">Generate copy with AI</h2>
              <select
                value={draft.language}
                onChange={(e) => update('language', e.target.value as AppLanguage)}
                className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              >
                <option value="en">English</option>
                <option value="ja">日本語</option>
                <option value="ne">नेपाली</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>

            <select
              value={selectedDish}
              onChange={(e) => {
                setSelectedDish(e.target.value);
                const dish = menuItems.find((m) => m.name === e.target.value);
                if (dish?.imageUrl) update('imageUrl', dish.imageUrl);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            >
              <option value="">Optional: Link verified menu item...</option>
              {menuItems.map((m) => (
                <option key={m.itemId} value={m.name}>
                  {m.name} ({m.currency === 'JPY' ? '¥' : m.currency}{m.price})
                </option>
              ))}
            </select>

            <textarea
              rows={2}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g., Winter special promotion for our steamed chicken momo"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            />

            {error ? <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p> : null}
            {warnings.length > 0 ? (
              <div className="text-xs text-amber-700 dark:text-amber-400 space-y-0.5">
                {warnings.map((w) => <p key={w}>Note: {w}</p>)}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={generating || !aiPrompt.trim()}
              className="w-full py-2 text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white inline-flex items-center justify-center gap-2"
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              {generating ? 'Generating...' : 'Apply AI Copy & Layout'}
            </button>
          </form>

          {/* Direct Canvas Editor */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold">Edit Poster Elements</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Format</label>
                <select
                  value={draft.format}
                  onChange={(e) => update('format', e.target.value as PosterFormatId)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                >
                  {POSTER_FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} ({f.aspectLabel})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Layout</label>
                <select
                  value={draft.layoutStyle}
                  onChange={(e) => update('layoutStyle', e.target.value as PosterLayoutStyle)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                >
                  <option value="full-bleed">Full Bleed</option>
                  <option value="editorial-split">Editorial Split</option>
                  <option value="framed-card">Framed Card</option>
                  <option value="minimal-top">Minimal Top</option>
                  <option value="bold-bottom">Bold Bottom</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Headline</label>
              <input
                value={draft.headline}
                onChange={(e) => update('headline', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Subheadline</label>
              <textarea
                rows={2}
                value={draft.subheadline}
                onChange={(e) => update('subheadline', e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Price / Offer badge</label>
                <input
                  value={draft.offerText}
                  onChange={(e) => update('offerText', e.target.value)}
                  placeholder="e.g., ¥980"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">CTA button</label>
                <input
                  value={draft.ctaText}
                  onChange={(e) => update('ctaText', e.target.value)}
                  placeholder="Reserve Table"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Footer (address / hours)</label>
              <input
                value={draft.footerText}
                onChange={(e) => update('footerText', e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 items-center">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Base</label>
                <input
                  type="color"
                  value={draft.primaryColor}
                  onChange={(e) => update('primaryColor', e.target.value)}
                  className="w-full h-9 rounded border border-slate-300 dark:border-slate-700 p-0.5 bg-white dark:bg-[#0B0E14]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Accent</label>
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => update('accentColor', e.target.value)}
                  className="w-full h-9 rounded border border-slate-300 dark:border-slate-700 p-0.5 bg-white dark:bg-[#0B0E14]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs mt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showLogo}
                  onChange={(e) => update('showLogo', e.target.checked)}
                />
                Show brand
              </label>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Choose photo from library</label>
              <div className="grid grid-cols-4 gap-2">
                {imageAssets.slice(0, 8).map((asset) => (
                  <button
                    key={asset.assetId}
                    type="button"
                    onClick={() => update('imageUrl', asset.previewUrl)}
                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                      draft.imageUrl === asset.previewUrl
                        ? 'border-blue-600'
                        : 'border-transparent hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={asset.previewUrl}
                      alt={asset.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0D111A] p-6 sm:p-8 flex items-center justify-center min-h-[460px]">
            <div className="w-full max-w-[480px]">
              <PosterPreview
                design={draft}
                restaurantName={restaurant.name}
                restaurantLogoUrl={restaurant.logoUrl}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold">Companion Social Caption</h3>
            <textarea
              rows={3}
              value={draft.caption}
              onChange={(e) => update('caption', e.target.value)}
              placeholder="Write or AI-generate your post caption..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            />
            <input
              value={draft.hashtags}
              onChange={(e) => update('hashtags', e.target.value)}
              placeholder="#TokyoEats #NepaliFood #Shibuya"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
