/** Barre de navigation de la page publique (connexion Google). */
export function AuthNavbar({ onSignIn }: { onSignIn: () => void }) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-[#090D14]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <a href="#top" className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap">
          LavoFlow
        </a>
        <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
          <a href="#features" className="hover:text-white transition-colors">Fonctionnalités</a>
          <a href="#workflow" className="hover:text-white transition-colors">Flux</a>
          <a href="#pricing" className="hover:text-white transition-colors">Tarifs FCFA</a>
          <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
        </nav>
        <button
          type="button"
          onClick={() => void onSignIn()}
          className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          Connexion
        </button>
      </div>
    </header>
  );
}
