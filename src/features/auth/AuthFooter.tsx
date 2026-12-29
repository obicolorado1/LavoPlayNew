import { PWAInstallButton } from '../../components/ui/PWAInstallButton';

/** Pied de page publique : marque, installation PWA, liens légaux. */
export function AuthFooter({ onOpenLegal }: { onOpenLegal: (doc: 'terms' | 'privacy') => void }) {
  return (
    <footer className="border-t border-slate-800/80 bg-[#070A10]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-4">
          <span className="font-display text-sm font-bold text-white">LavoFlow</span>
          <span>Gestion SaaS de stations de lavage · Abidjan</span>
        </div>
        <div className="flex items-center gap-4">
          <PWAInstallButton compact />
          <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-white cursor-pointer">
            CGU
          </button>
          <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-white cursor-pointer">
            Confidentialité
          </button>
        </div>
      </div>
    </footer>
  );
}
