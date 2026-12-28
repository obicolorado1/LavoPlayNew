import { ArrowLeft, Building2, Headset, LogOut, Moon, Shield, Sun } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { AdminConsoleView } from './AdminConsoleView';
import { WebmasterSupportTab } from './WebmasterSupportTab';

interface WebmasterPortalProps {
  onExitToApp: () => void;
}

export function WebmasterPortal({ onExitToApp }: WebmasterPortalProps) {
  const { user, isPlatformAdmin, signInGoogle, logout, authError } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [toast, setToast] = useState('');
  const [adminTab, setAdminTab] = useState<'stations' | 'support'>('stations');
  const [unreadSupport, setUnreadSupport] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  // Signed-out state: dedicated minimal webmaster auth screen
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#070A10] text-slate-100">
        <div className="w-full max-w-sm p-7 rounded-2xl bg-[#0F1623] border border-slate-800 space-y-5">
          <div className="flex items-center gap-2.5 text-sky-400">
            <Shield className="w-5 h-5" />
            <span className="font-mono text-xs uppercase tracking-widest font-semibold">
              LavoFlow · Webmaster
            </span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              Console plateforme
            </h1>
            <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
              Espace strictement réservé à l’administrateur SaaS. Les stations clientes et
              utilisateurs non autorisés ne disposent d’aucun accès.
            </p>
          </div>
          {authError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {authError}
            </div>
          )}
          <button
            type="button"
            onClick={() => void signInGoogle()}
            className="w-full min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            S’authentifier avec Google
          </button>
          <button
            type="button"
            onClick={onExitToApp}
            className="w-full min-h-[38px] text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            Retour à l’accueil
          </button>
        </div>
      </div>
    );
  }

  // Signed in, but NOT the verified webmaster: neutral 404 screen (no back-office disclosure)
  if (!isPlatformAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC] dark:bg-[#090D14] text-slate-900 dark:text-slate-100">
        <div className="max-w-sm text-center space-y-4">
          <p className="font-mono text-5xl font-bold text-slate-300 dark:text-slate-700 tabular-nums">
            404
          </p>
          <h1 className="font-display text-xl font-bold">Page introuvable</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            L’adresse demandée n’existe pas ou vous ne disposez pas des droits nécessaires.
          </p>
          <button
            type="button"
            onClick={onExitToApp}
            className="min-h-[44px] px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
          >
            Retour à mon espace
          </button>
        </div>
      </div>
    );
  }

  // Verified webmaster: standalone SaaS Admin Console
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#090D14] text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 h-16 px-4 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0D131F]/95 backdrop-blur-md flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Shield className="w-5 h-5 text-sky-500 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-base font-bold leading-tight truncate">
              LavoFlow Webmaster
            </p>
            <p className="text-[11px] text-slate-500 truncate font-mono">{user.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExitToApp}
            className="min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Espace station</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Changer de thème"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Déconnexion"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-500 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-6 lg:py-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAdminTab('stations')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
              adminTab === 'stations'
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Stations &amp; Facturation</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab('support')}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
              adminTab === 'support'
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Headset className="w-4 h-4" />
            <span>Support clients</span>
            {unreadSupport > 0 && (
              <span className="font-mono text-amber-400 font-bold tabular-nums">
                ({unreadSupport})
              </span>
            )}
          </button>
        </div>

        {adminTab === 'support' ? (
          <WebmasterSupportTab
            onToast={showToast}
            onUnreadTotalChange={setUnreadSupport}
          />
        ) : (
          <AdminConsoleView onToast={showToast} />
        )}
      </main>

      {toast && (
        <div className="fixed bottom-6 right-4 left-4 sm:left-auto z-50 px-4 py-3 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-sm font-medium shadow-xl sm:max-w-sm">
          {toast}
        </div>
      )}
    </div>
  );
}
