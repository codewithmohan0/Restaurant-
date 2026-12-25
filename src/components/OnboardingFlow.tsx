import { useState } from 'react';
import { AppLanguage, RestaurantProfile } from '../types/platform';

interface OnboardingFlowProps {
  initialProfile: RestaurantProfile;
  onComplete: (profile: RestaurantProfile) => void;
  onSkip?: () => void;
}

export function OnboardingFlow({ initialProfile, onComplete, onSkip }: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<RestaurantProfile>(initialProfile);

  function update<K extends keyof RestaurantProfile>(key: K, value: RestaurantProfile[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB] dark:bg-[#0B0E14] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-2xl w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-mono text-blue-700 dark:text-blue-400">Step {step} of 3</p>
            <h1 className="font-display text-2xl font-bold mt-1">Set up your restaurant profile</h1>
          </div>
          {onSkip ? (
            <button onClick={onSkip} className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
              Skip for now
            </button>
          ) : null}
        </div>

        <div className="mt-6 space-y-4">
          {step === 1 ? (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Restaurant name</label>
                  <input
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Cuisine type</label>
                  <input
                    value={form.cuisineType}
                    onChange={(e) => update('cuisineType', e.target.value)}
                    placeholder="e.g., Nepali & Indian"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Country</label>
                  <input
                    value={form.country}
                    onChange={(e) => update('country', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">City</label>
                  <input
                    value={form.city}
                    onChange={(e) => update('city', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Full address</label>
                <input
                  value={form.address}
                  onChange={(e) => update('address', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => update('phone', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Opening hours</label>
                  <input
                    value={form.openingHours}
                    onChange={(e) => update('openingHours', e.target.value)}
                    placeholder="Daily 11:30–15:00 · 17:00–22:30"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div>
                <label className="block text-xs font-medium mb-1">Restaurant description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Primary brand color</label>
                  <input
                    type="color"
                    value={form.primaryColor}
                    onChange={(e) => update('primaryColor', e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 p-1 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Accent color</label>
                  <input
                    type="color"
                    value={form.accentColor}
                    onChange={(e) => update('accentColor', e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 p-1 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Typography style</label>
                  <select
                    value={form.fontStyle}
                    onChange={(e) => update('fontStyle', e.target.value as RestaurantProfile['fontStyle'])}
                    className="w-full h-10 px-3 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  >
                    <option value="modern">Modern</option>
                    <option value="editorial">Editorial</option>
                    <option value="bold">Bold</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Instagram handle</label>
                  <input
                    value={form.instagramHandle}
                    onChange={(e) => update('instagramHandle', e.target.value)}
                    placeholder="@yourrestaurant"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Facebook page</label>
                  <input
                    value={form.facebookPage}
                    onChange={(e) => update('facebookPage', e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  />
                </div>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Brand personality</label>
                  <select
                    value={form.brandPersonality}
                    onChange={(e) => update('brandPersonality', e.target.value as RestaurantProfile['brandPersonality'])}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  >
                    <option value="contemporary">Contemporary</option>
                    <option value="premium">Premium</option>
                    <option value="casual">Casual</option>
                    <option value="family">Family-friendly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Design preference</label>
                  <select
                    value={form.designPreference}
                    onChange={(e) => update('designPreference', e.target.value as RestaurantProfile['designPreference'])}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  >
                    <option value="modern">Modern</option>
                    <option value="traditional">Traditional</option>
                    <option value="fusion">Fusion</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Preferred content language</label>
                  <select
                    value={form.preferredLanguage}
                    onChange={(e) => update('preferredLanguage', e.target.value as AppLanguage)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  >
                    <option value="en">English</option>
                    <option value="ja">日本語 (Japanese)</option>
                    <option value="ne">नेपाली (Nepali)</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Approval preference</label>
                  <select
                    value={form.approvalMode}
                    onChange={(e) => update('approvalMode', e.target.value as RestaurantProfile['approvalMode'])}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                  >
                    <option value="manual">Manual approval for every post</option>
                    <option value="campaign">Approve entire campaign</option>
                    <option value="preauthorized">Pre-authorized rules</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Target customers</label>
                <input
                  value={form.targetCustomers}
                  onChange={(e) => update('targetCustomers', e.target.value)}
                  placeholder="Office workers, local families, spice lovers..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                />
              </div>
            </>
          ) : null}
        </div>

        <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
          >
            Back
          </button>
          {step < 3 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="px-6 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
            >
              Continue
            </button>
          ) : (
            <button
              onClick={() => onComplete({ ...form, onboardingCompleted: true })}
              className="px-6 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
            >
              Save &amp; Enter Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
