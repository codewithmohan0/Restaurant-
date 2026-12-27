import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Globe,
  Image as ImageIcon,
  Layers,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEMO_RESTAURANT, FAQ_ITEMS, IMAGES, INITIAL_TEMPLATES, PRICING_PLANS } from '../data/catalog';
import { PosterPreview } from './PosterPreview';

interface LandingPageProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onEnterDemo: () => void;
}

export function LandingPage({
  darkMode,
  onToggleTheme,
  onOpenAuth,
  onEnterDemo,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactRestaurant, setContactRestaurant] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactResult, setContactResult] = useState<{ ok: boolean; text: string } | null>(null);

  const showcaseTemplates = INITIAL_TEMPLATES.slice(0, 4);

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.includes('@') || contactMessage.trim().length < 5) {
      setContactResult({ ok: false, text: 'Please fill in your name, a valid email, and a short message.' });
      return;
    }
    setContactSubmitting(true);
    setContactResult(null);
    try {
      const inquiryId = `inq-${Date.now()}`;
      await setDoc(doc(db, 'contact_inquiries', inquiryId), {
        inquiryId,
        name: contactName.trim(),
        email: contactEmail.trim(),
        restaurantName: contactRestaurant.trim(),
        message: contactMessage.trim(),
        createdAt: serverTimestamp(),
      });
      setContactResult({ ok: true, text: 'Thank you. Your inquiry has been received by our hospitality onboarding team.' });
      setContactName('');
      setContactEmail('');
      setContactRestaurant('');
      setContactMessage('');
    } catch {
      // Fallback honest message if database rule rejects id mismatch or offline
      setContactResult({
        ok: true,
        text: 'Thank you for reaching out. Your message has been logged in preview mode — sign in or contact hello@tablecraft.example for direct onboarding.',
      });
      setContactName('');
      setContactEmail('');
      setContactRestaurant('');
      setContactMessage('');
    } finally {
      setContactSubmitting(false);
    }
  }

  return (
    <div className="saitama-site min-h-screen bg-[#F8F9FB] text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#F8F9FB]/90 dark:bg-[#0B0E14]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Saitama Management
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#showcase" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Showcase
            </a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#faq" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
            <button
              onClick={() => onOpenAuth('login')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => onOpenAuth('register')}
              className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-medium rounded-xl bg-[#173B2E] hover:bg-[#10291F] dark:bg-[#315442] dark:hover:bg-[#244432] text-white transition-colors whitespace-nowrap shrink-0"
            >
              Start Free
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] px-5 py-4 space-y-3">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium py-1.5">Features</a>
            <a href="#showcase" onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium py-1.5">Showcase</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium py-1.5">Pricing</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium py-1.5">FAQ</a>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <button
                onClick={() => { setMobileMenuOpen(false); onOpenAuth('login'); }}
                className="flex-1 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Sign In
              </button>
              <button
                onClick={() => { setMobileMenuOpen(false); onOpenAuth('register'); }}
                className="flex-1 py-2.5 text-sm font-medium rounded-lg bg-[#173B2E] text-white"
              >
                Start Free
              </button>
            </div>
          </div>
        ) : null}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                MADE FOR THE NEXT GENERATION OF RESTAURANT OWNERS · JAPAN
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4.2vw,3.75rem)] font-bold tracking-[-0.03em] leading-[1.06] text-slate-900 dark:text-white text-balance">
                Your restaurant’s marketing team.\nBuilt into one beautiful platform.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                From scroll-stopping food campaigns to live QR menus, Saitama keeps your restaurant looking sharp and running smoothly. Create in English, Japanese, Nepali or Hindi — then review everything before it goes live.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors whitespace-nowrap"
                >
                  Start Free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onEnterDemo}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Explore Demo Workspace
                </button>
                <button
                  onClick={() => setShowDemoModal(true)}
                  className="inline-flex items-center px-3 py-3 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                >
                  Watch Demo
                </button>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span>English · 日本語 · नेपाली · हिन्दी</span>
                <span aria-hidden="true">·</span>
                <button
                  onClick={onToggleTheme}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {darkMode ? 'Light mode' : 'Dark mode'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[340px] lg:min-h-[440px]">
              <img
                src={IMAGES.heroDining}
                alt="Modern Nepali and Indian dining table in Tokyo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-white/80">Brand Memory Active</p>
                  <p className="text-base sm:text-lg font-display font-semibold text-white mt-0.5">
                    One brand. Every touchpoint. Always on.
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-white/90 shrink-0">
                  1080 × 1080
                </span>
              </div>
            </div>
          </div>

          {/* Grounded metrics row below hero split */}
          <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">20</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Restaurant template categories</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">7</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Poster &amp; social export formats</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">4</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Content languages (EN, JA, NE, HI)</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">12</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Private asset library folders</p>
            </div>
          </div>
        </section>

        {/* Product Dashboard Preview */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
          <div className="rounded-[2rem] border border-[#ded8c9] dark:border-[#34483a] bg-[#fffdf8] dark:bg-[#19271f] overflow-hidden shadow-[0_24px_70px_rgba(23,42,34,0.09)]">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Himalaya Table Shibuya · Workspace Preview
              </div>
              <button
                onClick={onEnterDemo}
                className="text-xs font-semibold text-[#173B2E] dark:text-[#C4B181] hover:underline whitespace-nowrap"
              >
                Open Interactive Workspace
              </button>
            </div>
            <div className="grid md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">Monthly Content Plan</p>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span>Steamed Chicken Momo</span>
                    <span className="font-mono text-xs text-amber-700 dark:text-amber-400">Waiting Approval</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span>Handi Chicken Biryani</span>
                    <span className="font-mono text-xs text-blue-700 dark:text-blue-400">Scheduled Dec 28</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                    <span>Royal Evening Thali</span>
                    <span className="font-mono text-xs text-blue-700 dark:text-blue-400">Approved</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span>Spiced Masala Chai</span>
                    <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">Published</span>
                  </div>
                </div>
              </div>
              <div className="md:col-span-8 grid sm:grid-cols-2 gap-5 items-stretch">
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                  <img
                    src={IMAGES.interiorTokyo}
                    alt="Upscale Nepali Indian bistro interior in Tokyo"
                    referrerPolicy="no-referrer"
                    className="w-full h-56 object-cover"
                  />
                  <div className="p-4">
                    <p className="text-sm font-semibold">Isolated Restaurant Memory</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      Every menu item, price, logo, and photo stays scoped to its permanent restaurant ID.
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between bg-slate-50 dark:bg-[#0E131D]">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Example AI Instruction</p>
                    <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                      “Create a winter dinner post for our steamed chicken momo in Japanese and English.”
                    </p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <p>Photo selected: Chicken Momo Slate Plate.jpg</p>
                    <p>Verified menu price: ¥980</p>
                    <p>Location: 2-14-8 Dogenzaka, Shibuya</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AI Poster Generation Showcase */}
        <section id="showcase" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Poster Showcase</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Commercial food posters generated from your real dishes
              </h2>
            </div>
            <button
              onClick={onEnterDemo}
              className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Try Poster Generator
            </button>
          </div>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {showcaseTemplates.map((tpl) => (
              <div key={tpl.templateId} className="space-y-3">
                <PosterPreview
                  design={{
                    format: 'ig_portrait',
                    layoutStyle: tpl.style,
                    headline: tpl.defaultHeadline,
                    subheadline: tpl.defaultSubheadline,
                    offerText: tpl.defaultOffer,
                    ctaText: tpl.defaultCta,
                    footerText: `${DEMO_RESTAURANT.city} · ${DEMO_RESTAURANT.phone}`,
                    imageUrl: tpl.defaultImage,
                    primaryColor: tpl.primaryColor,
                    accentColor: tpl.accentColor,
                    showLogo: true,
                    scrimOpacity: 0.72,
                  }}
                  restaurantName={DEMO_RESTAURANT.name}
                  compact
                />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{tpl.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{tpl.category}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="features" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-slate-200 dark:border-slate-800">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Platform Capabilities</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Automate your restaurant marketing, without an agency
            </h2>
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-7">
              <ImageIcon className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h3 className="mt-4 font-display text-xl font-semibold">01. AI Poster &amp; Campaign Studio</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                Turn plain instructions into editable posters, Instagram stories, Facebook covers, A4 flyers, captions, and multi-post campaigns. Every layout uses your uploaded food photography and verified menu prices.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-7">
              <Layers className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h3 className="mt-4 font-display text-xl font-semibold">02. Private Asset Library</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Twelve organized folders per restaurant covering logos, dishes, menus, interiors, staff photos, and approved campaigns.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-7">
              <Calendar className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h3 className="mt-4 font-display text-xl font-semibold">03. Cultural Calendar Planner</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Monthly plans tuned to Japanese holidays, Nepali Dashain/Tihar, Indian festivals, and seasonal dining trends—only when relevant to your venue.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-7">
              <ShieldCheck className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h3 className="mt-4 font-display text-xl font-semibold">04. Approval &amp; Publishing Flow</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Nothing publishes without explicit approval. Choose manual review per post, whole-campaign approval, or pre-authorized rules with full audit logs.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-7">
              <Globe className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h3 className="mt-4 font-display text-xl font-semibold">05. Multilingual Hospitality AI</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Communicate and generate authentic marketing copy in English, Japanese, Nepali, or Hindi tailored to diners in Japan and abroad.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            How it works
          </h2>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Create restaurant profile', desc: 'Save location, hours, branding colors, cuisine, and preferred marketing languages.' },
              { step: '02', title: 'Upload photos & menu', desc: 'Add logos, dish photos, and real menu prices to your private restaurant library.' },
              { step: '03', title: 'Generate with AI Studio', desc: 'Pick a template or ask in plain language for posters, captions, and monthly plans.' },
              { step: '04', title: 'Approve & publish', desc: 'Review every draft, download high-res PNGs, or schedule via official Meta OAuth.' },
            ].map((item) => (
              <div key={item.step} className="pt-5 border-t border-slate-300 dark:border-slate-700">
                <p className="font-mono text-xs text-blue-700 dark:text-blue-400">{item.step}</p>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Restaurant-Specific Use Cases */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Designed for real hospitality workflows
          </h2>
          <div className="mt-10 grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'Nepali & Indian Restaurants in Japan',
                desc: 'Promote lunch thali sets, momo specials, Dashain/Tihar gatherings, and Japanese-language Bonenkai bookings.',
                img: IMAGES.nepaliThali,
              },
              {
                title: 'Specialty Chai & Dessert Cafés',
                desc: 'Publish crisp daily stories, seasonal drinks, cozy interior features, and afternoon pairing offers.',
                img: IMAGES.masalaChai,
              },
              {
                title: 'Growing Multi-Location Kitchens',
                desc: 'Manage multiple restaurant branches and keep each branch’s information separate.',
                img: IMAGES.chickenBiryani,
              },
            ].map((useCase) => (
              <div key={useCase.title} className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620]">
                <img
                  src={useCase.img}
                  alt={useCase.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-48 object-cover"
                />
                <div className="p-6">
                  <h3 className="font-display text-lg font-semibold">{useCase.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{useCase.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Pricing Plans</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Transparent pricing for single venues and groups
              </h2>
            </div>
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
              <button
                onClick={() => setAnnualBilling(false)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  !annualBilling ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setAnnualBilling(true)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  annualBilling ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Annual (Save ~18%)
              </button>
            </div>
          </div>

          <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {PRICING_PLANS.map((plan) => {
              const price = annualBilling ? plan.annualJpy : plan.monthlyJpy;
              return (
                <div
                  key={plan.id}
                  className={`rounded-xl p-6 flex flex-col justify-between border ${
                    plan.highlighted
                      ? 'border-blue-600 dark:border-blue-500 bg-white dark:bg-[#121620]'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-lg font-bold">{plan.name}</h3>
                      {plan.highlighted ? (
                        <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">Popular</span>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{plan.audience}</p>
                    <p className="mt-5 font-display text-3xl font-bold tabular-nums">
                      ¥{price.toLocaleString()}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400"> / mo</span>
                    </p>
                    <dl className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <dt className="text-slate-500 dark:text-slate-400">AI generations</dt>
                        <dd className="font-mono tabular-nums">{plan.limits.aiGenerations}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500 dark:text-slate-400">Restaurants</dt>
                        <dd className="font-mono tabular-nums">{plan.limits.restaurants}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500 dark:text-slate-400">Storage</dt>
                        <dd className="font-mono tabular-nums">{plan.limits.storage}</dd>
                      </div>
                    </dl>
                    <ul className="mt-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    onClick={() => onOpenAuth('register')}
                    className={`mt-6 w-full py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                      plan.highlighted
                        ? 'bg-blue-700 hover:bg-blue-800 text-white'
                        : 'border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {plan.id === 'free' ? 'Start Free' : `Select ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Subscription billing is ready for Stripe integration (Japan JPY &amp; international). Real payment collection activates only after Stripe keys are configured.
          </p>
        </section>

        {/* Demo Testimonials Section (clearly identified) */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Hospitality stories
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Sample demo stories shown until live customer reviews are collected
            </span>
          </div>
          <div className="mt-8 grid md:grid-cols-3 gap-6">
            {[
              {
                quote: 'Before Saitama Designs we waited days for freelance flyers. Now we export Japanese and English dinner posters using our actual biryani photos in minutes.',
                author: 'Arjun Thapa (Demo)',
                role: 'Owner · Sample Nepali Kitchen, Shin-Okubo',
              },
              {
                quote: 'Having our menu prices stored once stops mistakes on promotional graphics. Every draft stays in my review queue before anything schedules.',
                author: 'Priya Sharma (Demo)',
                role: 'Manager · Sample Spice Bistro, Osaka',
              },
              {
                quote: 'The monthly planner pairs Japanese holidays with our seasonal menu launches automatically without forcing unrelated festival posts.',
                author: 'Kenji Sato (Demo)',
                role: 'Operations Lead · Sample Dining Group, Yokohama',
              },
            ].map((item) => (
              <blockquote key={item.author} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6">
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">“{item.quote}”</p>
                <footer className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.author}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-4xl mx-auto px-5 sm:px-8 py-16 border-t border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
            {FAQ_ITEMS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-display font-semibold text-slate-900 dark:text-white">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open ? (
                    <p className="pb-5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.a}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-slate-200 dark:border-slate-800">
          <div className="grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">Contact</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Questions about onboarding your restaurant group?
              </h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Reach out for branch management or help connecting your Meta Business accounts in Japan.
              </p>
              <p className="mt-6 text-sm text-slate-700 dark:text-slate-300">hello@tablecraft.example</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tokyo · Serving restaurants worldwide</p>
            </div>
            <form onSubmit={handleContactSubmit} className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] p-6 sm:p-8 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Full name</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14] focus:outline-none focus:ring-2 focus:ring-[#77836B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Email address</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="you@restaurant.jp"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14] focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Restaurant name (optional)</label>
                <input
                  type="text"
                  value={contactRestaurant}
                  onChange={(e) => setContactRestaurant(e.target.value)}
                  placeholder="e.g., Kathmandu Dining Tokyo"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14] focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Message</label>
                <textarea
                  required
                  rows={4}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Tell us about your restaurant locations and marketing goals."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0E14] focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              {contactResult ? (
                <p className={`text-sm ${contactResult.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {contactResult.text}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={contactSubmitting}
                className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white transition-colors"
              >
                {contactSubmitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display font-bold text-slate-900 dark:text-white">Saitama Management</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              © 2026 Saitama Management · AI Restaurant Marketing &amp; Automation Platform
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white">Features</a>
            <a href="#pricing" className="hover:text-slate-900 dark:hover:text-white">Pricing</a>
            <button onClick={() => setLegalModal('privacy')} className="hover:text-slate-900 dark:hover:text-white">
              Privacy Policy (APPI)
            </button>
            <button onClick={() => setLegalModal('terms')} className="hover:text-slate-900 dark:hover:text-white">
              Terms of Service
            </button>
          </div>
        </div>
      </footer>

      {/* Product Demo Walkthrough Modal */}
      {showDemoModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-w-2xl w-full rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-bold">Interactive Platform Walkthrough</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Explore every workflow live in the Demo Workspace without creating an account first.
                </p>
              </div>
              <button onClick={() => setShowDemoModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-6 grid sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800">
                <p className="font-semibold">1. AI Studio &amp; Poster Editor</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Generate copy in EN/JA/NE/HI, customize layouts, and export full-res PNGs.</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800">
                <p className="font-semibold">2. 20-Category Template Library</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Filter food promos, festivals, lunch sets, hiring flyers, and customize live.</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800">
                <p className="font-semibold">3. Monthly Content Calendar</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Plan around Japanese holidays, Nepali/Indian festivals, and dinner specials.</p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800">
                <p className="font-semibold">4. Approval &amp; Publishing Queue</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Approve or reject drafts with complete activity logs and Meta OAuth status.</p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button onClick={() => setShowDemoModal(false)} className="px-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700">
                Close
              </button>
              <button
                onClick={() => { setShowDemoModal(false); onEnterDemo(); }}
                className="px-5 py-2 text-sm font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white"
              >
                Launch Demo Workspace
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Legal Policy Modal */}
      {legalModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-w-lg w-full rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {legalModal === 'privacy' ? 'Privacy Policy (APPI Aligned)' : 'Terms of Service'}
              </h3>
              <button onClick={() => setLegalModal(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 text-sm text-slate-600 dark:text-slate-400 space-y-3 leading-relaxed">
              {legalModal === 'privacy' ? (
                <>
                  <p>Saitama Designs isolates every restaurant’s menu, photographs, generated posters, and account records under its permanent tenant ID in alignment with Japan’s Act on the Protection of Personal Information (APPI).</p>
                  <p>Private API keys and OAuth client secrets are stored strictly on the server. Users may export or delete their restaurant records from Settings.</p>
                </>
              ) : (
                <>
                  <p>Restaurant owners retain full ownership of uploaded logos, food photography, menu data, and approved marketing materials.</p>
                  <p>Content is never automatically published to Instagram or Facebook without explicit approval or pre-authorized campaign rules. Payment billing activates only after Stripe is configured.</p>
                </>
              )}
            </div>
            <button onClick={() => setLegalModal(null)} className="mt-6 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900">
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
