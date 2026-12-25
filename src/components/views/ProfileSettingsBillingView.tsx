import { useState } from 'react';
import { Check, Download } from 'lucide-react';
import { FAQ_ITEMS, PRICING_PLANS } from '../../data/catalog';
import { AppLanguage, IntegrationStatus, PlanTier, RestaurantProfile } from '../../types/platform';

interface ProfileViewProps {
  restaurant: RestaurantProfile;
  onSaveProfile: (profile: RestaurantProfile) => void;
}

export function RestaurantProfileView({ restaurant, onSaveProfile }: ProfileViewProps) {
  const [form, setForm] = useState<RestaurantProfile>(restaurant);
  const [saved, setSaved] = useState(false);

  function update<K extends keyof RestaurantProfile>(k: K, v: RestaurantProfile[K]) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveProfile(form);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }}
      className="space-y-6 max-w-4xl"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Restaurant Profile</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Brand memory supplied to AI generations for Tenant <span className="font-mono">{restaurant.restaurantId}</span>.
          </p>
        </div>
        <button type="submit" className="px-5 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white">
          Save Profile
        </button>
      </div>
      {saved ? <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Profile saved to brand memory.</p> : null}

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1">Restaurant name</label>
          <input value={form.name} onChange={(e) => update('name', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Cuisine type</label>
          <input value={form.cuisineType} onChange={(e) => update('cuisineType', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">City</label>
          <input value={form.city} onChange={(e) => update('city', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Country</label>
          <input value={form.country} onChange={(e) => update('country', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1">Address</label>
          <input value={form.address} onChange={(e) => update('address', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Opening hours</label>
          <input value={form.openingHours} onChange={(e) => update('openingHours', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Phone</label>
          <input value={form.phone} onChange={(e) => update('phone', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1">Brand description</label>
          <textarea rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Primary brand color</label>
          <input type="color" value={form.primaryColor} onChange={(e) => update('primaryColor', e.target.value)} className="w-full h-10 p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Accent color</label>
          <input type="color" value={form.accentColor} onChange={(e) => update('accentColor', e.target.value)} className="w-full h-10 p-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]" />
        </div>
      </div>
    </form>
  );
}

interface SettingsViewProps {
  language: AppLanguage;
  darkMode: boolean;
  restaurant: RestaurantProfile;
  integrationStatus: IntegrationStatus | null;
  onChangeLanguage: (lang: AppLanguage) => void;
  onToggleTheme: () => void;
  onChangeApprovalMode: (mode: RestaurantProfile['approvalMode']) => void;
  onExportData: () => void;
}

export function SettingsView({
  language,
  darkMode,
  restaurant,
  integrationStatus,
  onChangeLanguage,
  onToggleTheme,
  onChangeApprovalMode,
  onExportData,
}: SettingsViewProps) {
  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Settings</h1>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-sm">Interface language</p>
            <p className="text-xs text-slate-500">Default language for navigation and AI prompts</p>
          </div>
          <select
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
          >
            <option value="en">English</option>
            <option value="ja">日本語 (Japanese)</option>
            <option value="ne">नेपाली (Nepali)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <p className="font-semibold text-sm">Appearance</p>
            <p className="text-xs text-slate-500">Switch between crisp light and obsidian dark mode</p>
          </div>
          <button
            onClick={onToggleTheme}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
          >
            {darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <p className="font-semibold text-sm">Publishing approval rule</p>
            <p className="text-xs text-slate-500">Never publish automatically without owner authorization</p>
          </div>
          <select
            value={restaurant.approvalMode}
            onChange={(e) => onChangeApprovalMode(e.target.value as RestaurantProfile['approvalMode'])}
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
          >
            <option value="manual">Manual approval per post</option>
            <option value="campaign">Whole-campaign approval</option>
            <option value="preauthorized">Pre-authorized rules</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 space-y-3">
        <h2 className="font-display text-base font-semibold">Server Integration Status</h2>
        {[
          integrationStatus?.gemini,
          integrationStatus?.meta,
          integrationStatus?.stripe,
        ].filter(Boolean).map((item) => (
          <div key={item!.label} className="flex items-center justify-between text-xs py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
            <span>{item!.label}</span>
            <span className={item!.configured ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-400 font-semibold'}>
              {item!.configured ? 'Configured' : 'Configuration Required'}
            </span>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-sm">Export restaurant data (APPI compliance)</p>
          <p className="text-xs text-slate-500">Download a JSON copy of your profile, menu, and saved designs</p>
        </div>
        <button
          onClick={onExportData}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
        >
          <Download className="w-3.5 h-3.5" />
          Export JSON
        </button>
      </div>
    </div>
  );
}

interface BillingViewProps {
  currentPlan: PlanTier;
  aiUsedCount: number;
}

export function BillingView({ currentPlan, aiUsedCount }: BillingViewProps) {
  const [annual, setAnnual] = useState(true);
  const [notice, setNotice] = useState('');

  async function handleSelectPlan(plan: PlanTier) {
    setNotice('');
    try {
      const res = await fetch('/api/billing/checkout-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const json = await res.json();
      setNotice(json.message || 'Stripe configuration is required for live billing.');
    } catch {
      setNotice('Unable to check Stripe billing configuration.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Billing &amp; Subscription</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Current plan: <strong className="capitalize">{currentPlan}</strong> · {aiUsedCount} AI runs this month
          </p>
        </div>
        <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
          <button onClick={() => setAnnual(false)} className={`px-3 py-1.5 text-xs font-semibold rounded-md ${!annual ? 'bg-white dark:bg-slate-900 shadow-sm' : ''}`}>Monthly</button>
          <button onClick={() => setAnnual(true)} className={`px-3 py-1.5 text-xs font-semibold rounded-md ${annual ? 'bg-white dark:bg-slate-900 shadow-sm' : ''}`}>Annual</button>
        </div>
      </div>

      {notice ? (
        <div className="rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/20 p-4 text-xs text-amber-900 dark:text-amber-200">
          {notice}
        </div>
      ) : null}

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {PRICING_PLANS.map((plan) => (
          <div key={plan.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-5 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-lg font-bold">{plan.name}</h2>
              <p className="font-display text-2xl font-bold tabular-nums mt-3">
                ¥{(annual ? plan.annualJpy : plan.monthlyJpy).toLocaleString()}
                <span className="text-xs font-normal text-slate-500"> / mo</span>
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              onClick={() => handleSelectPlan(plan.id)}
              className="mt-5 w-full py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {currentPlan === plan.id ? 'Current Plan' : `Preview ${plan.name}`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HelpView() {
  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">Help &amp; Support</h1>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] divide-y divide-slate-100 dark:divide-slate-800">
        {FAQ_ITEMS.map((item) => (
          <div key={item.q} className="p-5">
            <h2 className="font-display font-semibold text-sm">{item.q}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
