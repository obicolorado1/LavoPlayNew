import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { slideUp } from '../../lib/motion';

const HERO_IMG = '/src/assets/images/hero_carwash_station_1798472740047.jpg';

interface AuthHeroProps {
  pendingInviteCode: string;
  authError: string;
  onSignIn: () => void;
}

/** Section héros : accroche, invitation détectée, erreur auth, CTA essai. */
export function AuthHero({ pendingInviteCode, authError, onSignIn }: AuthHeroProps) {
  return (
    <section id="top" className="relative overflow-hidden border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <motion.div variants={slideUp} initial="initial" animate="animate" className="lg:col-span-6 space-y-6">
          {pendingInviteCode && (
            <div className="p-3.5 rounded-xl bg-sky-500/12 border border-sky-500/35 text-sm text-sky-200">
              Invitation détectée (<span className="font-mono font-semibold">{pendingInviteCode}</span>).
              Connectez-vous avec Google pour rejoindre immédiatement la station.
            </div>
          )}

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-white text-balance">
            Le SaaS qui pilote chaque station de lavage sans friction.
          </h1>
          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
            File d’attente FIFO, affectation intelligente des baies et laveurs, caisse FCFA,
            multi-stations et contrôle des rôles — pensé mobile-first et prêt pour le hors ligne.
          </p>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {authError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="min-h-[48px] px-6 rounded-xl bg-sky-600 hover:bg-sky-500 active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center gap-2.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{pendingInviteCode ? 'Accepter l’invitation avec Google' : 'Essai gratuit 14 jours'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#pricing"
              className="min-h-[48px] px-5 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 text-sm font-medium inline-flex items-center whitespace-nowrap"
            >
              Voir les tarifs
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
            <span>Sans carte bancaire</span>
            <span>Multi-stations &amp; RBAC</span>
            <span>Wave · Orange Money · MTN</span>
          </div>
        </motion.div>

        <div className="lg:col-span-6">
          <div className="relative rounded-2xl overflow-hidden border border-slate-800 aspect-[16/10] bg-slate-950 shadow-2xl">
            <img
              src={HERO_IMG}
              alt="Station de lavage automobile moderne au crépuscule à Abidjan"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090D14]/85 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-3">
              <div>
                <p className="font-mono text-lg font-bold tabular-nums text-white">FIFO</p>
                <p className="text-[11px] text-slate-300">Alertes attente</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold tabular-nums text-white">XOF</p>
                <p className="text-[11px] text-slate-300">Caisse &amp; reçus</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold tabular-nums text-white">PWA</p>
                <p className="text-[11px] text-slate-300">Hors ligne</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
