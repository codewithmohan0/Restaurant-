import { useEffect, useState } from 'react';
import { uploadPrivateAsset, privatePreview, removePrivateAsset } from './lib/privateAssets';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FolderOpen,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Settings,
  Share2,
  Shield,
  Sparkles,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { AuthModal, RegistrationExtras } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { OnboardingFlow } from './components/OnboardingFlow';
import { AdminPanelView } from './components/views/AdminPanelView';
import { AiStudioView } from './components/views/AiStudioView';
import { CalendarView } from './components/views/CalendarView';
import { CampaignsView, PostsQueueView } from './components/views/CampaignsAndPostsView';
import { LibraryView } from './components/views/LibraryView';
import { OverviewView } from './components/views/OverviewView';
import { PosterGeneratorView } from './components/views/PosterGeneratorView';
import {
  BillingView,
  HelpView,
  RestaurantProfileView,
  SettingsView,
} from './components/views/ProfileSettingsBillingView';
import { AnalyticsView, SocialAccountsView } from './components/views/SocialAndAnalyticsView';
import { TemplatesView } from './components/views/TemplatesView';
import {
  DEMO_ASSETS,
  DEMO_CALENDAR,
  DEMO_CAMPAIGNS,
  DEMO_DESIGNS,
  DEMO_LOGS,
  DEMO_MENU_ITEMS,
  DEMO_NOTIFICATIONS,
  DEMO_RESTAURANT,
  IMAGES,
  INITIAL_TEMPLATES,
  UI_LABELS,
} from './data/catalog';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  ActivityLogEntry,
  AppLanguage,
  AppNotification,
  AssetRecord,
  CalendarEntry,
  CampaignRecord,
  ContentStatus,
  DashboardTab,
  IntegrationStatus,
  MenuItem,
  PlanTier,
  PosterDesign,
  RestaurantProfile,
  TemplateItem,
} from './types/platform';

const DEMO_STORAGE_KEY = 'tablecraft_demo_state_v1';

function createInitialPosterDraft(restaurant: RestaurantProfile): PosterDesign {
  return {
    designId: `des-${Date.now()}`,
    restaurantId: restaurant.restaurantId,
    ownerId: restaurant.ownerId,
    title: 'Signature Dish Spotlight',
    format: 'ig_square',
    templateId: 'tpl-01',
    layoutStyle: 'full-bleed',
    headline: 'Steamed Chicken Momo',
    subheadline: 'Hand-pleated daily with roasted tomato sesame achar.',
    offerText: '¥980',
    ctaText: 'Reserve Table',
    footerText: [restaurant.address || restaurant.city, restaurant.openingHours].filter(Boolean).join(' · '),
    caption: 'Warm up your evening with authentic steamed chicken momo served fresh from our kitchen.',
    hashtags: '#NepaliFood #TokyoEats #ChickenMomo #RestaurantSpecial',
    imageUrl: IMAGES.chickenMomo,
    primaryColor: restaurant.primaryColor || '#0F172A',
    accentColor: restaurant.accentColor || '#1E40AF',
    showLogo: true,
    scrimOpacity: 0.72,
    language: restaurant.preferredLanguage || 'en',
    status: 'draft',
    platform: 'instagram',
    createdAtIso: new Date().toISOString(),
    updatedAtIso: new Date().toISOString(),
  };
}

function TablecraftApp() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tablecraft_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [authReady, setAuthReady] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [authError, setAuthError] = useState('');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [pendingExtras, setPendingExtras] = useState<RegistrationExtras | undefined>(undefined);

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [restaurant, setRestaurant] = useState<RestaurantProfile>(DEMO_RESTAURANT);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEMO_MENU_ITEMS);
  const [assets, setAssets] = useState<AssetRecord[]>(DEMO_ASSETS);
  const [designs, setDesigns] = useState<PosterDesign[]>(DEMO_DESIGNS);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>(DEMO_CAMPAIGNS);
  const [calendarEntries, setCalendarEntries] = useState<CalendarEntry[]>(DEMO_CALENDAR);
  const [logs, setLogs] = useState<ActivityLogEntry[]>(DEMO_LOGS);
  const [notifications, setNotifications] = useState<AppNotification[]>(DEMO_NOTIFICATIONS);
  const [templates, setTemplates] = useState<TemplateItem[]>(INITIAL_TEMPLATES);
  const [posterDraft, setPosterDraft] = useState<PosterDesign>(() => createInitialPosterDraft(DEMO_RESTAURANT));
  const [plan, setPlan] = useState<PlanTier>('free');
  const [aiUsedCount, setAiUsedCount] = useState<number>(12);
  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus | null>(null);

  const isAdminAuthorized = Boolean(
    firebaseUser && firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified
  );

  useEffect(() => {
    const original=window.fetch.bind(window);
    window.fetch=async (input,init) => {
      const req=new Request(input,init);
      const u=new URL(req.url);
      if(u.origin===window.location.origin && u.pathname.startsWith('/api/ai/')) {
        const token=await auth.currentUser?.getIdToken();
        if(token){ const headers=new Headers(req.headers); headers.set('Authorization','Bearer '+token); return original(new Request(req,{headers})); }
      }
      return original(req);
    };
    return () => { window.fetch=original; };
  }, []);

  // Sync Tailwind v4 dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('tablecraft_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  // Check Firestore connectivity and server integration status on boot
  useEffect(() => {
    testConnection();
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((data) => setIntegrationStatus(data))
      .catch(() => null);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setVerified(Boolean(user?.emailVerified));
      setAuthReady(true);
      if (user) {
        setIsDemoMode(false);
        if (!user.emailVerified) { setWorkspaceLoading(false); return; }
        setWorkspaceLoading(true);
        try {
          await hydrateUserWorkspace(user, pendingExtras || JSON.parse(sessionStorage.getItem('registrationExtras') || 'null') || undefined);
          setPendingExtras(undefined);
          sessionStorage.removeItem('registrationExtras');
          setAuthError('');
        } catch { setAuthError('Workspace could not be loaded. Please retry.'); } finally {
          setWorkspaceLoading(false);
        }
      } else {
        setWorkspaceLoading(false);
      }
    });
    return unsub;
  }, []);

  // Persist demo workspace locally
  useEffect(() => {
    if (!isDemoMode) return;
    try {
      localStorage.setItem(
        DEMO_STORAGE_KEY,
        JSON.stringify({
          restaurant,
          menuItems,
          designs,
          campaigns,
          calendarEntries,
          logs,
          aiUsedCount,
          language,
        })
      );
    } catch {
      // Ignore quota
    }
  }, [isDemoMode, restaurant, menuItems, designs, campaigns, calendarEntries, logs, aiUsedCount, language]);

  async function hydrateUserWorkspace(user: User, extras?: RegistrationExtras) {
    try {
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      let activeRestaurantId = '';
      if (!userSnap.exists()) {
        activeRestaurantId = `rest-${user.uid}`;
        const batch = writeBatch(db);
        batch.set(userRef, {
          uid: user.uid,
          fullName: extras?.fullName || user.displayName || user.email?.split('@')[0] || 'Restaurant Owner',
          email: user.email || '',
          phone: extras?.phone || '',
          country: extras?.country || 'Japan',
          preferredLanguage: extras?.preferredLanguage || 'en',
          activeRestaurantId,
          plan: 'free',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const newRest: RestaurantProfile = {
          restaurantId: activeRestaurantId,
          ownerId: user.uid,
          name: extras?.restaurantName || `${user.displayName || 'My'} Restaurant`,
          category: extras?.restaurantType || 'Nepali & Indian Restaurant',
          cuisineType: extras?.restaurantType || 'Nepali & Indian',
          country: extras?.country || 'Japan',
          city: 'Tokyo',
          address: '',
          phone: extras?.phone || '',
          email: user.email || '',
          website: '',
          openingHours: '',
          googleMapsUrl: '',
          description: '',
          targetCustomers: '',
          preferredLanguage: extras?.preferredLanguage || 'en',
          instagramHandle: '',
          facebookPage: '',
          primaryColor: '#0F172A',
          secondaryColor: '#1E293B',
          accentColor: '#1E40AF',
          fontStyle: 'modern',
          brandPersonality: 'contemporary',
          designPreference: 'modern',
          postingFrequency: '3 posts / week',
          approvalMode: 'manual',
          logoUrl: '',
          onboardingCompleted: false,
          status: 'active',
        };
        batch.set(doc(db, 'restaurants', activeRestaurantId), {
          ...newRest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();

        setRestaurant(newRest);
        setPosterDraft(createInitialPosterDraft(newRest));
        setMenuItems([]);
        setAssets([]);
        setDesigns([]);
        setCampaigns([]);
        setCalendarEntries([]);
        setLogs([
          {
            logId: `log-${Date.now()}`,
            restaurantId: activeRestaurantId,
            action: 'Workspace Created',
            detail: `Permanent tenant ID ${activeRestaurantId} provisioned.`,
            actor: user.displayName || 'Owner',
            createdAtIso: new Date().toISOString(),
          },
        ]);
        setPlan('free');
        setAiUsedCount(0);
        setNeedsOnboarding(true);
        return;
      }

      const userData = userSnap.data();
      activeRestaurantId = userData.activeRestaurantId || '';
      setPlan((userData.plan as PlanTier) || 'free');
      setLanguage((userData.preferredLanguage as AppLanguage) || 'en');

      if (!activeRestaurantId) {
        const restQ = query(collection(db, 'restaurants'), where('ownerId', '==', user.uid), limit(1));
        const restSnap = await getDocs(restQ);
        if (!restSnap.empty) {
          activeRestaurantId = restSnap.docs[0].id;
        }
      }

      if (activeRestaurantId) {
        const restSnap = await getDoc(doc(db, 'restaurants', activeRestaurantId));
        if (restSnap.exists()) {
          const rData = restSnap.data() as RestaurantProfile;
          setRestaurant(rData);
          setPosterDraft(createInitialPosterDraft(rData));
          setNeedsOnboarding(!rData.onboardingCompleted);

          // Load isolated tenant subcollections
          const [menusSnap, designsSnap, campSnap, calSnap, assetsSnap] = await Promise.all([
            getDocs(query(collection(db, 'restaurants', activeRestaurantId, 'menus'), where('ownerId', '==', user.uid), limit(50))),
            getDocs(query(collection(db, 'restaurants', activeRestaurantId, 'designs'), where('ownerId', '==', user.uid), limit(50))),
            getDocs(query(collection(db, 'restaurants', activeRestaurantId, 'campaigns'), where('ownerId', '==', user.uid), limit(30))),
            getDocs(query(collection(db, 'restaurants', activeRestaurantId, 'calendar'), where('ownerId', '==', user.uid), limit(60))),
            getDocs(query(collection(db, 'restaurants', activeRestaurantId, 'assets'), where('ownerId', '==', user.uid), limit(100))),
          ]);

          setMenuItems(menusSnap.docs.map((d) => d.data() as MenuItem));
          setDesigns(
            designsSnap.docs.map((d) => {
              const raw = d.data();
              return {
                ...createInitialPosterDraft(rData),
                ...raw,
                designId: d.id,
                createdAtIso: new Date().toISOString(),
                updatedAtIso: new Date().toISOString(),
              } as PosterDesign;
            })
          );
          setCampaigns(
            campSnap.docs.map((d) => {
              const raw = d.data();
              return {
                campaignId: d.id,
                restaurantId: activeRestaurantId,
                ownerId: user.uid,
                name: raw.name || 'Campaign',
                type: raw.type || 'Promotion',
                objective: raw.objective || '',
                language: (raw.language as AppLanguage) || 'en',
                status: raw.status || 'draft',
                postCount: raw.postCount || 0,
                posts: [],
                createdAtIso: new Date().toISOString(),
              };
            })
          );
          setCalendarEntries(
            calSnap.docs.map((d) => d.data() as CalendarEntry)
          );
          setAssets(await Promise.all(assetsSnap.docs.map(async d => {
            const raw=d.data();
            const a={...raw,createdAtIso:raw.createdAt?.toDate?.().toISOString() || ''} as AssetRecord;
            try { a.previewUrl=await privatePreview(a); } catch { a.previewUrl=''; }
            return a;
          })));
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }
  }

  async function handleUploadFile(file: File, folder: AssetRecord['folder']) {
    if (isDemoMode || !firebaseUser?.emailVerified || restaurant.ownerId!==firebaseUser.uid) throw new Error('Verified restaurant owner required');
    const a=await uploadPrivateAsset(firebaseUser.uid,restaurant.restaurantId,folder,file);
    const {previewUrl,createdAtIso,...record}=a;
    try { await setDoc(doc(db,'restaurants',restaurant.restaurantId,'assets',a.assetId),{...record,createdAt:serverTimestamp()}); }
    catch(e){ await removePrivateAsset(a).catch(()=>undefined); throw e; }
    try { a.previewUrl=await privatePreview(a); } catch { a.previewUrl=''; }
    setAssets(prev=>[a,...prev]);
  }
  async function handleDeleteAsset(id: string) {
    const a=assets.find(x=>x.assetId===id);
    if(!a || !firebaseUser || a.ownerId!==firebaseUser.uid)return;
    try { await removePrivateAsset(a); await deleteDoc(doc(db,'restaurants',restaurant.restaurantId,'assets',id)); if(a.previewUrl.startsWith('blob:'))URL.revokeObjectURL(a.previewUrl); setAssets(prev=>prev.filter(x=>x.assetId!==id)); } catch { setAuthError('Delete failed. Reload and retry.'); }
  }
  async function handleRenameAsset(id: string,name: string) {
    if(!name.trim() || !firebaseUser)return;
    const n=name.slice(0,180);
    try { await updateDoc(doc(db,'restaurants',restaurant.restaurantId,'assets',id),{name:n}); setAssets(prev=>prev.map(a=>a.assetId===id?{...a,name:n}:a)); } catch { setAuthError('Rename failed. Reload and retry.'); }
  }

  function enterDemoWorkspace() {
    try {
      const saved = localStorage.getItem(DEMO_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.restaurant) setRestaurant(parsed.restaurant);
        if (parsed.menuItems) setMenuItems(parsed.menuItems);
        if (parsed.designs) setDesigns(parsed.designs);
        if (parsed.campaigns) setCampaigns(parsed.campaigns);
        if (parsed.calendarEntries) setCalendarEntries(parsed.calendarEntries);
        if (parsed.logs) setLogs(parsed.logs);
        if (typeof parsed.aiUsedCount === 'number') setAiUsedCount(parsed.aiUsedCount);
        if (parsed.language) setLanguage(parsed.language);
      } else {
        setRestaurant(DEMO_RESTAURANT);
        setMenuItems(DEMO_MENU_ITEMS);
        setAssets(DEMO_ASSETS);
        setDesigns(DEMO_DESIGNS);
        setCampaigns(DEMO_CAMPAIGNS);
        setCalendarEntries(DEMO_CALENDAR);
        setLogs(DEMO_LOGS);
        setPosterDraft(createInitialPosterDraft(DEMO_RESTAURANT));
      }
    } catch {
      // fallback to defaults
    }
    setIsDemoMode(true);
    setNeedsOnboarding(false);
    setActiveTab('overview');
  }

  function addLog(action: string, detail: string) {
    const entry: ActivityLogEntry = {
      logId: `log-${Date.now()}`,
      restaurantId: restaurant.restaurantId,
      action,
      detail,
      actor: isDemoMode ? 'Demo Owner' : firebaseUser?.displayName || 'Owner',
      createdAtIso: new Date().toISOString(),
    };
    setLogs((prev) => [entry, ...prev].slice(0, 40));

    if (!isDemoMode && firebaseUser) {
      setDoc(doc(db, 'restaurants', restaurant.restaurantId, 'activity_logs', entry.logId), {
        logId: entry.logId,
        restaurantId: restaurant.restaurantId,
        ownerId: firebaseUser.uid,
        actorUid: firebaseUser.uid,
        action: entry.action.slice(0, 120),
        detail: entry.detail.slice(0, 400),
        createdAt: serverTimestamp(),
      }).catch(() => null);
    }
  }

  function pushNotification(title: string, detail: string, type: AppNotification['type'] = 'info') {
    setNotifications((prev) => [
      { id: `n-${Date.now()}`, title, detail, type, read: false, createdAtIso: new Date().toISOString() },
      ...prev,
    ]);
  }

  async function handleSaveRestaurantProfile(profile: RestaurantProfile) {
    setRestaurant(profile);
    setNeedsOnboarding(false);
    setLanguage(profile.preferredLanguage);
    addLog('Profile Updated', `Saved brand identity for ${profile.name}.`);
    if (!isDemoMode && firebaseUser) {
      try {
        await updateDoc(doc(db, 'restaurants', profile.restaurantId), {
          name: profile.name,
          category: profile.category,
          cuisineType: profile.cuisineType,
          country: profile.country,
          city: profile.city,
          address: profile.address,
          phone: profile.phone,
          email: profile.email,
          website: profile.website,
          openingHours: profile.openingHours,
          googleMapsUrl: profile.googleMapsUrl,
          description: profile.description,
          targetCustomers: profile.targetCustomers,
          preferredLanguage: profile.preferredLanguage,
          instagramHandle: profile.instagramHandle,
          facebookPage: profile.facebookPage,
          primaryColor: profile.primaryColor,
          secondaryColor: profile.secondaryColor,
          accentColor: profile.accentColor,
          fontStyle: profile.fontStyle,
          brandPersonality: profile.brandPersonality,
          designPreference: profile.designPreference,
          postingFrequency: profile.postingFrequency,
          approvalMode: profile.approvalMode,
          onboardingCompleted: true,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `restaurants/${profile.restaurantId}`);
      }
    }
  }

  async function handleSaveDesign(design: PosterDesign, submitForApproval: boolean) {
    const id = design.designId.startsWith('des-') ? design.designId : `des-${Date.now()}`;
    const nextDesign: PosterDesign = {
      ...design,
      designId: id,
      restaurantId: restaurant.restaurantId,
      ownerId: restaurant.ownerId,
      status: submitForApproval ? 'waiting_approval' : 'draft',
      updatedAtIso: new Date().toISOString(),
    };
    setDesigns((prev) => {
      const idx = prev.findIndex((d) => d.designId === id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextDesign;
        return copy;
      }
      return [nextDesign, ...prev];
    });
    addLog(
      submitForApproval ? 'Submitted for Approval' : 'Draft Saved',
      `"${nextDesign.title}" (${nextDesign.format}).`
    );
    if (submitForApproval) {
      pushNotification('Content waiting for approval', `"${nextDesign.title}" is ready for review.`, 'warning');
    }

    if (!isDemoMode && firebaseUser) {
      try {
        await setDoc(doc(db, 'restaurants', restaurant.restaurantId, 'designs', id), {
          designId: id,
          restaurantId: restaurant.restaurantId,
          ownerId: firebaseUser.uid,
          title: (nextDesign.title || 'Untitled').slice(0, 140),
          format: nextDesign.format,
          templateId: nextDesign.templateId.slice(0, 128),
          headline: nextDesign.headline.slice(0, 180),
          subheadline: nextDesign.subheadline.slice(0, 260),
          offerText: nextDesign.offerText.slice(0, 120),
          ctaText: nextDesign.ctaText.slice(0, 80),
          caption: nextDesign.caption.slice(0, 2200),
          hashtags: nextDesign.hashtags.slice(0, 500),
          language: nextDesign.language,
          status: nextDesign.status,
          platform: nextDesign.platform,
          scheduledAt: nextDesign.scheduledAt || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `restaurants/${restaurant.restaurantId}/designs/${id}`);
      }
    }
  }

  async function handleUpdateDesignStatus(designId: string, status: ContentStatus, scheduledAt?: string) {
    setDesigns((prev) =>
      prev.map((d) => (d.designId === designId ? { ...d, status, scheduledAt: scheduledAt ?? d.scheduledAt } : d))
    );
    const target = designs.find((d) => d.designId === designId);
    addLog(`Status: ${status.replace('_', ' ')}`, `"${target?.title || designId}" updated.`);
    if (status === 'scheduled') {
      pushNotification('Post scheduled', `"${target?.title || 'Post'}" queued for ${scheduledAt || 'upcoming slot'}.`, 'info');
    }
    if (!isDemoMode && firebaseUser) {
      try {
        await updateDoc(doc(db, 'restaurants', restaurant.restaurantId, 'designs', designId), {
          status,
          scheduledAt: scheduledAt || target?.scheduledAt || '',
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking
      }
    }
  }

  async function handleDeleteDesign(designId: string) {
    setDesigns((prev) => prev.filter((d) => d.designId !== designId));
    if (!isDemoMode && firebaseUser) {
      await deleteDoc(doc(db, 'restaurants', restaurant.restaurantId, 'designs', designId)).catch(() => null);
    }
  }

  async function handleAddMenuItem(item: MenuItem) {
    setMenuItems((prev) => [item, ...prev]);
    addLog('Menu Item Added', `Verified price saved for ${item.name} (¥${item.price}).`);
    if (!isDemoMode && firebaseUser) {
      await setDoc(doc(db, 'restaurants', restaurant.restaurantId, 'menus', item.itemId), {
        itemId: item.itemId,
        restaurantId: restaurant.restaurantId,
        ownerId: firebaseUser.uid,
        name: item.name.slice(0, 120),
        category: item.category.slice(0, 60),
        price: item.price,
        currency: item.currency.slice(0, 10),
        description: item.description.slice(0, 500),
        isSignature: Boolean(item.isSignature),
        createdAt: serverTimestamp(),
      }).catch(() => null);
    }
  }

  async function handleDeleteMenuItem(itemId: string) {
    setMenuItems((prev) => prev.filter((m) => m.itemId !== itemId));
    if (!isDemoMode && firebaseUser) {
      await deleteDoc(doc(db, 'restaurants', restaurant.restaurantId, 'menus', itemId)).catch(() => null);
    }
  }

  function handleExportData() {
    const blob = new Blob(
      [JSON.stringify({ restaurant, menuItems, designs, campaigns, calendarEntries, exportedAt: new Date().toISOString() }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tablecraft-${restaurant.restaurantId}-export.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSignOut() {
    if (isDemoMode) {
      setIsDemoMode(false);
    } else {
      await signOut(auth);
    }
    setActiveTab('overview');
  }

  // Keep the interface responsive while Firebase resolves the signed-in workspace.
  if (!authReady || (firebaseUser && workspaceLoading)) {
    return (
      <div className="min-h-screen flex bg-[#F8F9FB] dark:bg-[#0B0E14] animate-pulse" aria-label="Loading workspace" role="status">
        <aside className="hidden lg:flex w-64 shrink-0 flex-col gap-5 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F131C] p-5">
          <div className="h-8 w-36 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 9 }).map((_, i) => <div key={i} className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800/70" />)}
          </div>
        </aside>
        <main className="min-w-0 flex-1 p-5 sm:p-8">
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-4 h-9 w-64 max-w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="mt-8 grid grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />)}
          </div>
          <div className="mt-6 grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 h-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
            <div className="h-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
          </div>
          <p className="mt-6 text-xs text-slate-400 not-italic animate-none">Preparing your workspace…</p>
        </main>
      </div>
    );
  }

  if (firebaseUser && !verified) return <main className="p-8"><p>Verify your email to open your private workspace.</p><button onClick={async () => { await firebaseUser.reload(); const token=await firebaseUser.getIdTokenResult(true); if(token.claims.email_verified){ setVerified(true); setWorkspaceLoading(true); try { await hydrateUserWorkspace(firebaseUser, JSON.parse(sessionStorage.getItem('registrationExtras') || 'null') || undefined); sessionStorage.removeItem('registrationExtras'); setAuthError(''); } catch { setAuthError('Workspace could not be loaded.'); } finally { setWorkspaceLoading(false); } } else setAuthError('Email is not verified yet.'); }}>I verified my email</button><button onClick={() => signOut(auth)}>Sign out</button>{authError}</main>;
  if (firebaseUser && authError) return <main className="p-8"><p role="alert">{authError}</p><button onClick={() => window.location.reload()}>Retry</button><button onClick={() => signOut(auth)}>Sign out</button></main>;
  // Public SaaS Homepage when not logged in and not in demo mode
  if (!firebaseUser && !isDemoMode) {
    return (
      <>
        <LandingPage
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onOpenAuth={(m) => setAuthModal(m)}
          onEnterDemo={enterDemoWorkspace}
        />
        {authModal ? (
          <AuthModal
            mode={authModal}
            onClose={() => setAuthModal(null)}
            onEnterDemo={() => { setAuthModal(null); enterDemoWorkspace(); }}
            onSuccessGoogle={(extras) => {
              setPendingExtras(extras);
              if (extras) sessionStorage.setItem('registrationExtras', JSON.stringify(extras));
              setAuthModal(null);
            }}
          />
        ) : null}
      </>
    );
  }

  // Guided onboarding for new real accounts
  if (firebaseUser && needsOnboarding) {
    return (
      <OnboardingFlow
        initialProfile={restaurant}
        onComplete={handleSaveRestaurantProfile}
        onSkip={() => setNeedsOnboarding(false)}
      />
    );
  }

  const t = UI_LABELS[language];
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  const navItems: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: t.overview, icon: LayoutDashboard },
    { id: 'studio', label: t.studio, icon: Sparkles },
    { id: 'posters', label: t.posters, icon: ImageIcon },
    { id: 'templates', label: t.templates, icon: LayoutGrid },
    { id: 'library', label: t.library, icon: FolderOpen },
    { id: 'calendar', label: t.calendar, icon: Calendar },
    { id: 'campaigns', label: t.campaigns, icon: Megaphone },
    { id: 'social', label: t.social, icon: Share2 },
    { id: 'scheduled', label: t.scheduled, icon: Clock },
    { id: 'published', label: t.published, icon: CheckCircle2 },
    { id: 'analytics', label: t.analytics, icon: BarChart3 },
    { id: 'profile', label: t.profile, icon: Store },
    { id: 'settings', label: t.settings, icon: Settings },
    { id: 'billing', label: t.billing, icon: CreditCard },
    { id: 'help', label: t.help, icon: HelpCircle },
    ...(isAdminAuthorized || isDemoMode ? [{ id: 'admin' as DashboardTab, label: t.admin, icon: Shield }] : []),
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-20 px-5 flex items-center justify-between border-b border-[#ded8c9] dark:border-[#34483a] shrink-0">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Saitama Management
        </span>
        <button onClick={() => setMobileSidebarOpen(false)} className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-[13px] font-medium rounded-xl transition-colors text-left ${
                active
                  ? 'bg-[#e8ede5] text-[#173b2e] dark:bg-[#294535] dark:text-[#e4d6b5]'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>{isDemoMode ? 'Exit Demo' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="saitama-dashboard min-h-screen flex bg-[#F8F9FB] text-slate-900 dark:bg-[#0B0E14] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#ded8c9] dark:border-[#34483a] bg-[#fffdf8] dark:bg-[#142219] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0F131C] h-full shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-[#F8F9FB]/90 dark:bg-[#0B0E14]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
              <span className="text-slate-400">{restaurant.name} / </span>
              <span className="text-slate-900 dark:text-white">{navItems.find((n) => n.id === activeTab)?.label}</span>
              {isDemoMode ? (
                <span className="ml-2 text-xs font-mono text-amber-700 dark:text-amber-400">· {t.demoMode}</span>
              ) : null}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              aria-label="Language"
              className="hidden sm:block px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620]"
            >
              <option value="en">EN</option>
              <option value="ja">日本語</option>
              <option value="ne">नेपाली</option>
              <option value="hi">हिन्दी</option>
            </select>

            <button
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                setShowNotifications((v) => !v);
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
              }}
              aria-label="Notifications"
              className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 ? (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-700 text-white text-[10px] font-mono flex items-center justify-center">
                  {unreadNotifications}
                </span>
              ) : null}
            </button>

            {showNotifications ? (
              <div className="absolute right-0 top-12 w-80 max-w-[90vw] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121620] shadow-lg p-4 space-y-3 z-50">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">Notifications</p>
                  <button onClick={() => setShowNotifications(false)} className="text-xs text-slate-400 hover:text-slate-600">Close</button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-2.5">
                      <p className="text-xs font-semibold">{n.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{n.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' ? (
            <OverviewView
              language={language}
              restaurant={restaurant}
              designs={designs}
              campaigns={campaigns}
              logs={logs}
              aiUsedCount={aiUsedCount}
              connectedSocialCount={integrationStatus?.meta.configured ? 1 : 0}
              onNavigate={setActiveTab}
              onUpdateDesignStatus={handleUpdateDesignStatus}
              onEditDesign={(d) => {
                setPosterDraft(d);
                setActiveTab('posters');
              }}
            />
          ) : null}

          {activeTab === 'studio' ? (
            <AiStudioView
              restaurant={restaurant}
              menuItems={menuItems}
              language={language}
              onIncrementAiUsage={() => setAiUsedCount((c) => c + 1)}
              onSaveCampaign={(camp) => {
                setCampaigns((prev) => [camp, ...prev]);
                pushNotification('Campaign saved', `"${camp.name}" added to your campaigns list.`, 'success');
                setActiveTab('campaigns');
              }}
              onSendCaptionToPoster={(caption, hashtags, headline) => {
                setPosterDraft((prev) => ({
                  ...prev,
                  headline,
                  caption,
                  hashtags,
                  updatedAtIso: new Date().toISOString(),
                }));
                setActiveTab('posters');
              }}
              onLog={addLog}
            />
          ) : null}

          {activeTab === 'posters' ? (
            <PosterGeneratorView
              restaurant={restaurant}
              menuItems={menuItems}
              assets={assets}
              draft={posterDraft}
              onChangeDraft={setPosterDraft}
              onSaveDesign={handleSaveDesign}
              onIncrementAiUsage={() => setAiUsedCount((c) => c + 1)}
              onLog={addLog}
            />
          ) : null}

          {activeTab === 'templates' ? (
            <TemplatesView
              restaurant={restaurant}
              templates={templates}
              onUseTemplate={(tpl) => {
                setPosterDraft({
                  designId: `des-${Date.now()}`,
                  restaurantId: restaurant.restaurantId,
                  ownerId: restaurant.ownerId,
                  title: tpl.name,
                  format: tpl.format,
                  templateId: tpl.templateId,
                  layoutStyle: tpl.style,
                  headline: tpl.defaultHeadline,
                  subheadline: tpl.defaultSubheadline,
                  offerText: tpl.defaultOffer,
                  ctaText: tpl.defaultCta,
                  footerText: [restaurant.address || restaurant.city, restaurant.openingHours].filter(Boolean).join(' · '),
                  caption: `${tpl.defaultHeadline} — ${tpl.defaultSubheadline}`,
                  hashtags: `#${restaurant.city.replace(/\s+/g, '')}Dining`,
                  imageUrl: tpl.defaultImage,
                  primaryColor: tpl.primaryColor,
                  accentColor: tpl.accentColor,
                  showLogo: true,
                  scrimOpacity: 0.72,
                  language,
                  status: 'draft',
                  platform: 'instagram',
                  createdAtIso: new Date().toISOString(),
                  updatedAtIso: new Date().toISOString(),
                });
                setActiveTab('posters');
              }}
              onDuplicateTemplate={(tpl) => {
                setTemplates((prev) => [
                  { ...tpl, templateId: `tpl-${Date.now()}`, name: `${tpl.name} Copy` },
                  ...prev,
                ]);
              }}
            />
          ) : null}

          {activeTab === 'library' ? (
            <LibraryView
              restaurant={restaurant}
              assets={assets}
              menuItems={menuItems}
              templates={templates}
              onUseTemplate={(tpl) => {
                setPosterDraft({
                  ...createInitialPosterDraft(restaurant),
                  title: tpl.name,
                  format: tpl.format,
                  templateId: tpl.templateId,
                  layoutStyle: tpl.style,
                  headline: tpl.defaultHeadline,
                  subheadline: tpl.defaultSubheadline,
                  offerText: tpl.defaultOffer,
                  ctaText: tpl.defaultCta,
                  imageUrl: tpl.defaultImage,
                  primaryColor: tpl.primaryColor,
                  accentColor: tpl.accentColor,
                });
                setActiveTab('posters');
              }}
              onUploadFile={handleUploadFile}
              onDeleteAsset={(id) => { void handleDeleteAsset(id); }}
              onRenameAsset={(id,name) => { void handleRenameAsset(id,name); }}
              onAddMenuItem={handleAddMenuItem}
              onDeleteMenuItem={handleDeleteMenuItem}
            />
          ) : null}

          {activeTab === 'calendar' ? (
            <CalendarView
              restaurant={restaurant}
              menuItems={menuItems}
              entries={calendarEntries}
              language={language}
              onReplaceEntries={async (entries) => {
                if (!isDemoMode) {
                  if (!firebaseUser?.emailVerified) throw new Error('Sign in to save your calendar.');
                  const changed = entries.filter(e => !calendarEntries.some(old => old.entryId === e.entryId && JSON.stringify(old) === JSON.stringify(e)));
                  if (changed.length) {
                    const batch = writeBatch(db);
                    for (const entry of changed) {
                      if (entry.restaurantId !== restaurant.restaurantId || entry.ownerId !== firebaseUser.uid) throw new Error('Invalid restaurant ownership.');
                      const existing = calendarEntries.some(e => e.entryId === entry.entryId);
                      const ref = doc(db, 'restaurants', restaurant.restaurantId, 'calendar', entry.entryId);
                      if (existing) {
                        const { entryId, restaurantId, ownerId, ...fields } = entry;
                        batch.update(ref, { ...fields, updatedAt: serverTimestamp() });
                      } else {
                        batch.set(ref, { ...entry, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
                      }
                    }
                    await batch.commit();
                  }
                }
                setCalendarEntries(entries);
              }}
              onUpdateStatus={(entryId, status) => {
                setCalendarEntries((prev) => prev.map((e) => (e.entryId === entryId ? { ...e, status } : e)));
                addLog('Calendar Updated', `Entry moved to ${status.replace('_', ' ')}.`);
              }}
              onDeleteEntry={(id) => setCalendarEntries((prev) => prev.filter((e) => e.entryId !== id))}
              onIncrementAiUsage={() => setAiUsedCount((c) => c + 1)}
              onLog={addLog}
            />
          ) : null}

          {activeTab === 'campaigns' ? (
            <CampaignsView
              campaigns={campaigns}
              onUpdateStatus={(id, status) => {
                setCampaigns((prev) => prev.map((c) => (c.campaignId === id ? { ...c, status } : c)));
                addLog('Campaign Status', `Campaign updated to ${status}.`);
              }}
              onGoToStudio={() => setActiveTab('studio')}
            />
          ) : null}

          {activeTab === 'social' ? (
            <SocialAccountsView restaurant={restaurant} integrationStatus={integrationStatus} />
          ) : null}

          {activeTab === 'scheduled' ? (
            <PostsQueueView
              mode="scheduled"
              restaurant={restaurant}
              designs={designs}
              onUpdateStatus={handleUpdateDesignStatus}
              onEditDesign={(d) => {
                setPosterDraft(d);
                setActiveTab('posters');
              }}
              onDeleteDesign={handleDeleteDesign}
            />
          ) : null}

          {activeTab === 'published' ? (
            <PostsQueueView
              mode="published"
              restaurant={restaurant}
              designs={designs}
              onUpdateStatus={handleUpdateDesignStatus}
              onEditDesign={(d) => {
                setPosterDraft(d);
                setActiveTab('posters');
              }}
              onDeleteDesign={handleDeleteDesign}
            />
          ) : null}

          {activeTab === 'analytics' ? (
            <AnalyticsView
              designs={designs}
              calendarEntries={calendarEntries}
              connectedSocialCount={integrationStatus?.meta.configured ? 1 : 0}
            />
          ) : null}

          {activeTab === 'profile' ? (
            <RestaurantProfileView restaurant={restaurant} onSaveProfile={handleSaveRestaurantProfile} />
          ) : null}

          {activeTab === 'settings' ? (
            <SettingsView
              language={language}
              darkMode={darkMode}
              restaurant={restaurant}
              integrationStatus={integrationStatus}
              onChangeLanguage={(l) => setLanguage(l)}
              onToggleTheme={() => setDarkMode((d) => !d)}
              onChangeApprovalMode={(mode) => handleSaveRestaurantProfile({ ...restaurant, approvalMode: mode })}
              onExportData={handleExportData}
            />
          ) : null}

          {activeTab === 'billing' ? (
            <BillingView currentPlan={plan} aiUsedCount={aiUsedCount} />
          ) : null}

          {activeTab === 'help' ? <HelpView /> : null}

          {activeTab === 'admin' ? (
            <AdminPanelView
              isAdminAuthorized={isAdminAuthorized}
              isDemoMode={isDemoMode}
              restaurant={restaurant}
              designs={designs}
              templates={templates}
              integrationStatus={integrationStatus}
              onAddTemplate={(tpl) => setTemplates((prev) => [tpl, ...prev])}
              onToggleTemplate={(id) =>
                setTemplates((prev) => prev.map((t) => (t.templateId === id ? { ...t, active: !t.active } : t)))
              }
              onDeleteTemplate={(id) => setTemplates((prev) => prev.filter((t) => t.templateId !== id))}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TablecraftApp />
    </ErrorBoundary>
  );
}
