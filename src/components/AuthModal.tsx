import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { AppLanguage } from '../types/platform';

export interface RegistrationExtras {
  fullName: string;
  phone: string;
  country: string;
  restaurantName: string;
  restaurantType: string;
  preferredLanguage: AppLanguage;
}

interface AuthModalProps {
  mode: 'login' | 'register';
  onClose: () => void;
  onSuccessGoogle: (extras?: RegistrationExtras) => void;
  onEnterDemo: () => void;
}

export function AuthModal({ mode: initialMode, onClose, onSuccessGoogle, onEnterDemo }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Japan');
  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantType, setRestaurantType] = useState('Nepali & Indian Restaurant');
  const [preferredLanguage, setPreferredLanguage] = useState<AppLanguage>('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleGoogle() {
    setLoading(true);
    setError('');
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccessGoogle({
        fullName: fullName.trim(),
        phone: phone.trim(),
        country: country.trim(),
        restaurantName: restaurantName.trim(),
        restaurantType,
        preferredLanguage,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, email.trim());
        setInfo('Password reset link sent if the account exists and email/password auth is enabled.');
      } else if (mode === 'register') {
        const credential=await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(credential.user);
        onSuccessGoogle({
          fullName: fullName.trim() || email.split('@')[0],
          phone: phone.trim(),
          country: country.trim(),
          restaurantName: restaurantName.trim(),
          restaurantType,
          preferredLanguage,
        });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onSuccessGoogle();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication error.';
      if (message.includes('operation-not-allowed')) {
        setError('Email/password sign-in is not enabled in the Firebase console yet. Please use Google Sign-In or enable Email/Password in Firebase Authentication > Sign-in method.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 my-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {mode === 'login' ? 'Sign in to Tablecraft' : mode === 'register' ? 'Create restaurant account' : 'Reset password'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Each restaurant receives its own private, isolated workspace.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode !== 'reset' ? (
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <span>Continue with Google</span>
            </button>
            <button
              type="button"
              onClick={() => { onClose(); onEnterDemo(); }}
              className="w-full py-2 px-4 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Explore Demo Workspace (No sign-in required)
            </button>
            <div className="relative py-2 flex items-center">
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              <span className="mx-3 text-[11px] text-slate-400">or email</span>
              <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            </div>
          </div>
        ) : null}

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === 'register' ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                />
                <input
                  type="tel"
                  placeholder="Phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Restaurant name"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                />
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as AppLanguage)}
                  className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
                >
                  <option value="en">English</option>
                  <option value="ja">日本語</option>
                  <option value="ne">नेपाली</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </div>
              <select
                value={restaurantType}
                onChange={(e) => setRestaurantType(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
              >
                <option>Nepali &amp; Indian Restaurant</option>
                <option>Nepali Restaurant</option>
                <option>Indian Restaurant</option>
                <option>Café &amp; Bakery</option>
                <option>Japanese Restaurant</option>
                <option>Korean Restaurant</option>
                <option>Chinese Restaurant</option>
                <option>International Bistro</option>
              </select>
            </>
          ) : null}

          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
          />

          {mode !== 'reset' ? (
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14]"
            />
          ) : null}

          {error ? <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">{error}</p> : null}
          {info ? <p className="text-xs text-emerald-700 dark:text-emerald-400 leading-relaxed">{info}</p> : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors disabled:opacity-60"
          >
            {loading
              ? 'Processing...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          {mode === 'login' ? (
            <>
              <button onClick={() => setMode('reset')} className="hover:text-slate-900 dark:hover:text-white">
                Forgot password?
              </button>
              <button onClick={() => setMode('register')} className="font-semibold text-blue-700 dark:text-blue-400 hover:underline">
                Create account
              </button>
            </>
          ) : (
            <button onClick={() => setMode('login')} className="font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              Back to sign in
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
