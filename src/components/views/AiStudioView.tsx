import { useState } from 'react';
import { Copy, Check, Send, Loader2 } from 'lucide-react';
import { AppLanguage, CampaignRecord, MenuItem, RestaurantProfile } from '../../types/platform';

interface AiStudioViewProps {
  restaurant: RestaurantProfile;
  menuItems: MenuItem[];
  language: AppLanguage;
  onIncrementAiUsage: () => void;
  onSaveCampaign: (campaign: CampaignRecord) => void;
  onSendCaptionToPoster: (caption: string, hashtags: string, headline: string) => void;
  onLog: (action: string, detail: string) => void;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface CaptionVariant {
  title: string;
  caption: string;
  cta: string;
  hashtags: string;
}

export function AiStudioView({
  restaurant,
  menuItems,
  language,
  onIncrementAiUsage,
  onSaveCampaign,
  onSendCaptionToPoster,
  onLog,
}: AiStudioViewProps) {
  const [mode, setMode] = useState<'assistant' | 'caption' | 'campaign'>('assistant');
  const [targetLang, setTargetLang] = useState<AppLanguage>(language);

  // Assistant state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Hello! I'm your dedicated AI Marketing Director for ${restaurant.name} (${restaurant.restaurantId}). I have ${menuItems.length} saved menu items with verified prices in memory. Ask me for posters, Japanese/Nepali/Hindi captions, monthly ideas, or seasonal campaigns.`,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  // Caption state
  const [capPrompt, setCapPrompt] = useState('');
  const [capPlatform, setCapPlatform] = useState<'instagram' | 'facebook' | 'announcement' | 'story'>('instagram');
  const [capTone, setCapTone] = useState<'warm' | 'refined' | 'direct' | 'festive'>('warm');
  const [capLoading, setCapLoading] = useState(false);
  const [capError, setCapError] = useState('');
  const [capVariants, setCapVariants] = useState<CaptionVariant[]>([]);
  const [capWarnings, setCapWarnings] = useState<string[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  // Campaign state
  const [campType, setCampType] = useState('Weekend Offer');
  const [campGoal, setCampGoal] = useState('');
  const [campPostCount, setCampPostCount] = useState(4);
  const [campLoading, setCampLoading] = useState(false);
  const [campError, setCampError] = useState('');
  const [campPreview, setCampPreview] = useState<CampaignRecord | null>(null);

  const brandPayload = {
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
  };

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: chatInput.trim() }];
    setMessages(nextMessages);
    setChatInput('');
    setChatError('');
    setChatLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: brandPayload,
          language: targetLang,
          messages: nextMessages.slice(-12),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Assistant failed');
      setMessages((prev) => [...prev, { role: 'assistant', content: json.reply }]);
      onIncrementAiUsage();
      onLog('AI Assistant Consultation', `Generated response in ${targetLang.toUpperCase()}.`);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach AI service.');
    } finally {
      setChatLoading(false);
    }
  }

  async function handleGenerateCaptions(e: React.FormEvent) {
    e.preventDefault();
    if (!capPrompt.trim() || capLoading) return;
    setCapLoading(true);
    setCapError('');
    setCapWarnings([]);
    try {
      const res = await fetch('/api/ai/caption', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: brandPayload,
          prompt: capPrompt.trim(),
          platform: capPlatform,
          language: targetLang,
          tone: capTone,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Caption generation failed');
      setCapVariants(json.data.variants || []);
      setCapWarnings(json.data.warnings || []);
      onIncrementAiUsage();
      onLog('Captions Generated', `Created ${json.data.variants?.length || 0} ${capPlatform} variants in ${targetLang.toUpperCase()}.`);
    } catch (err) {
      setCapError(err instanceof Error ? err.message : 'Unable to generate captions.');
    } finally {
      setCapLoading(false);
    }
  }

  async function handleGenerateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!campGoal.trim() || campLoading) return;
    setCampLoading(true);
    setCampError('');
    try {
      const res = await fetch('/api/ai/campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: brandPayload,
          campaignType: campType,
          goal: campGoal.trim(),
          language: targetLang,
          postCount: campPostCount,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Campaign generation failed');
      const camp: CampaignRecord = {
        campaignId: `camp-${Date.now()}`,
        restaurantId: restaurant.restaurantId,
        ownerId: restaurant.ownerId,
        name: json.data.campaignName,
        type: campType,
        objective: json.data.summary,
        language: targetLang,
        status: 'waiting_approval',
        postCount: json.data.posts?.length || campPostCount,
        posts: json.data.posts || [],
        createdAtIso: new Date().toISOString(),
      };
      setCampPreview(camp);
      onIncrementAiUsage();
      onLog('Campaign Drafted', `Drafted "${camp.name}" (${camp.postCount} posts).`);
    } catch (err) {
      setCampError(err instanceof Error ? err.message : 'Unable to generate campaign.');
    } finally {
      setCampLoading(false);
    }
  }

  function copyText(text: string, idx: number) {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1600);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">AI Marketing Studio</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Grounded in {restaurant.name}’s saved menu, prices, hours, and location.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {[
              { id: 'assistant', label: 'AI Assistant' },
              { id: 'caption', label: 'Captions' },
              { id: 'campaign', label: 'Campaigns' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setMode(tab.id as 'assistant' | 'caption' | 'campaign')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  mode === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value as AppLanguage)}
            aria-label="Output language"
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121620]"
          >
            <option value="en">English</option>
            <option value="ja">日本語</option>
            <option value="ne">नेपाली</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>
      </div>

      {/* Assistant Mode */}
      {mode === 'assistant' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] flex flex-col h-[560px]">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Quick prompts:</span>
            {[
              'Create a Japanese Instagram caption for our chicken momo',
              'Give me 5 weekday dinner promotion ideas',
              'Plan a New Year hospitality announcement',
            ].map((p) => (
              <button
                key={p}
                onClick={() => setChatInput(p)}
                className="text-blue-700 dark:text-blue-400 hover:underline"
              >
                “{p}”
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 dark:bg-[#0B0E14] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {chatLoading ? (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                Drafting response using brand memory...
              </div>
            ) : null}
          </div>

          {chatError ? (
            <div className="px-5 py-2 text-xs text-rose-600 dark:text-rose-400 border-t border-slate-200 dark:border-slate-800">
              {chatError}
            </div>
          ) : null}

          <form onSubmit={handleSendChat} className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask in English, 日本語, नेपाली, or हिन्दी..."
              className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14] focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      ) : null}

      {/* Caption Generator Mode */}
      {mode === 'caption' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleGenerateCaptions} className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 space-y-4 self-start">
            <h2 className="font-display text-lg font-semibold">Generate platform copy</h2>
            <div>
              <label className="block text-xs font-medium mb-1">What are you promoting?</label>
              <textarea
                rows={4}
                required
                value={capPrompt}
                onChange={(e) => setCapPrompt(e.target.value)}
                placeholder="e.g., Highlight our steamed chicken momo (¥980) for cold Tokyo evenings"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Channel</label>
                <select
                  value={capPlatform}
                  onChange={(e) => setCapPlatform(e.target.value as typeof capPlatform)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                >
                  <option value="instagram">Instagram Post</option>
                  <option value="story">Instagram Story</option>
                  <option value="facebook">Facebook Post</option>
                  <option value="announcement">Announcement</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tone</label>
                <select
                  value={capTone}
                  onChange={(e) => setCapTone(e.target.value as typeof capTone)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                >
                  <option value="warm">Warm Hospitality</option>
                  <option value="refined">Refined Editorial</option>
                  <option value="direct">Direct Offer</option>
                  <option value="festive">Festive</option>
                </select>
              </div>
            </div>
            {capError ? <p className="text-xs text-rose-600 dark:text-rose-400">{capError}</p> : null}
            <button
              type="submit"
              disabled={capLoading}
              className="w-full py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white"
            >
              {capLoading ? 'Generating 3 variations...' : 'Generate Captions'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {capWarnings.length > 0 ? (
              <div className="rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-800 dark:text-amber-300">
                <p className="font-semibold">Details to verify before publishing:</p>
                <ul className="list-disc pl-4 mt-1 space-y-0.5">
                  {capWarnings.map((w) => <li key={w}>{w}</li>)}
                </ul>
              </div>
            ) : null}

            {capVariants.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                Your 3 AI-generated caption variations will appear here.
              </div>
            ) : (
              capVariants.map((v, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-semibold text-sm">{v.title}</h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyText(`${v.caption}\n\n${v.hashtags}`, idx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border border-slate-300 dark:border-slate-700"
                      >
                        {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedIdx === idx ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        onClick={() => onSendCaptionToPoster(v.caption, v.hashtags, v.title)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md bg-blue-700 text-white hover:bg-blue-800"
                      >
                        Use in Poster
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{v.caption}</p>
                  <p className="text-xs font-medium text-blue-700 dark:text-blue-400">CTA: {v.cta}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{v.hashtags}</p>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* Campaign Generator Mode */}
      {mode === 'campaign' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleGenerateCampaign} className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 space-y-4 self-start">
            <h2 className="font-display text-lg font-semibold">Build multi-post campaign</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Campaign type</label>
              <select
                value={campType}
                onChange={(e) => setCampType(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              >
                <option>Weekend Offer</option>
                <option>New Menu Launch</option>
                <option>Special Discount</option>
                <option>Lunch Promotion</option>
                <option>Dinner Promotion</option>
                <option>Happy Hour</option>
                <option>Festival / Seasonal</option>
                <option>Grand Opening</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Objective &amp; verified details</label>
              <textarea
                rows={4}
                required
                value={campGoal}
                onChange={(e) => setCampGoal(e.target.value)}
                placeholder="e.g., Fill weekend tables by showcasing Saffron Chicken Biryani (¥1,480) and Royal Evening Thali (¥1,950)."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Number of posts ({campPostCount})</label>
              <input
                type="range"
                min={2}
                max={8}
                value={campPostCount}
                onChange={(e) => setCampPostCount(Number(e.target.value))}
                className="w-full"
              />
            </div>
            {campError ? <p className="text-xs text-rose-600 dark:text-rose-400">{campError}</p> : null}
            <button
              type="submit"
              disabled={campLoading}
              className="w-full py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white"
            >
              {campLoading ? 'Generating campaign...' : 'Generate Campaign'}
            </button>
          </form>

          <div className="lg:col-span-7">
            {!campPreview ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                Generated multi-post campaign schedules will appear here for review before saving.
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h3 className="font-display text-lg font-bold">{campPreview.name}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{campPreview.objective}</p>
                  </div>
                  <button
                    onClick={() => {
                      onSaveCampaign(campPreview);
                      setCampPreview(null);
                      setCampGoal('');
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white"
                  >
                    Save to Campaigns
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {campPreview.posts.map((post, idx) => (
                    <div key={idx} className="py-3.5">
                      <p className="text-xs font-mono text-blue-700 dark:text-blue-400">
                        Day +{post.dayOffset} · {post.platform.toUpperCase()}
                      </p>
                      <p className="font-semibold text-sm mt-1">{post.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{post.caption}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
