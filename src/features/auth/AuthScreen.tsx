import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  GitBranch,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { PWAInstallButton } from '../../components/ui/PWAInstallButton';
import { useAuth } from '../../context/AuthContext';
import { formatXof } from '../../lib/format';
import { slideUp } from '../../lib/motion';
import { PLAN_ORDER, SAAS_PLANS } from '../../lib/saasPlans';
import type { BillingCycle } from '../../types/domain';

const HERO_IMG = '/src/assets/images/hero_carwash_station_1798472740047.jpg';

const FAQ_ITEMS = [
  {
    q: 'Comment fonctionne l’essai gratuit de 14 jours ?',
    a: 'À la création de votre station, vous profitez immédiatement de toutes les fonctionnalités (file FIFO, dispatch, caisse FCFA, équipe et mode hors ligne) sans carte bancaire.',
  },
  {
    q: 'Puis-je gérer plusieurs stations de lavage avec un seul compte ?',
    a: 'Oui. Les forfaits Pro (3 stations) et Entreprise (10 stations) permettent de basculer d’un site à l’autre depuis la barre latérale ou sur mobile avec isolation complète des données.',
  },
  {
    q: 'Comment mes gérants et réceptionnistes accèdent-ils à la station ?',
    a: 'Générez un lien ou un code d’invitation depuis l’onglet Équipe > Accès & Rôles. Chaque collaborateur reçoit un rôle strict (Gérant, Réceptionniste ou Laveur).',
  },
  {
    q: 'Que se passe-t-il en cas de coupure internet à la station ?',
    a: 'LavoFlow fonctionne comme une PWA hors ligne : les nouveaux tickets sont mis en file d’attente locale sur l’appareil et synchronisés automatiquement dès le retour du réseau.',
  },
  {
    q: 'Quels moyens de paiement acceptez-vous pour l’abonnement SaaS ?',
    a: 'Wave, Orange Money, MTN MoMo, carte bancaire ou virement. Chaque activation génère une facture numérotée consultable dans votre espace Abonnement.',
  },
];

export function AuthScreen() {
  const { signInGoogle, authError, pendingInviteCode } = useAuth();
  const [cycle, setCycle] = useState<BillingCycle>('MONTHLY');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null);

  return (
    <div className="min-h-screen bg-[#090D14] text-slate-100">
      {/* Top Navbar */}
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
            onClick={() => void signInGoogle()}
            className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            Connexion
          </button>
        </div>
      </header>

      {/* Hero Section */}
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
                onClick={() => void signInGoogle()}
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

      {/* Capabilities */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">Plateforme complète</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white text-balance">
            Tout ce qu’il faut pour opérer une station rentable — ou un réseau entier.
          </h2>
        </div>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: GitBranch,
              title: 'Dispatch & affectation atomique',
              text: 'Recommandation automatique de la baie compatible et des laveurs disponibles sans double réservation.',
            },
            {
              icon: Wallet,
              title: 'Caisse FCFA & sessions contrôlées',
              text: 'Encaissements Espèces, Mobile Money et Carte, reçus numérotés, écarts de caisse et export CSV.',
            },
            {
              icon: Users,
              title: 'Multi-utilisateurs & RBAC strict',
              text: 'Invitez vos gérants, réceptionnistes et laveurs par lien sécurisé avec des droits isolés par rôle.',
            },
            {
              icon: BarChart3,
              title: 'Multi-stations centralisé',
              text: 'Basculez entre vos sites en un clic avec séparation étanche des clients, catalogues et recettes.',
            },
            {
              icon: ShieldCheck,
              title: 'Journal d’audit & facturation',
              text: 'Traçabilité immuable des actions sensibles, quotas d’abonnement clairs et factures numérotées.',
            },
            {
              icon: Smartphone,
              title: 'PWA terrain & résilience',
              text: 'Installable sur Android et iPhone, thème clair plein soleil ou sombre, brouillons hors ligne synchronisés.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="p-6 rounded-2xl bg-[#0F1623] border border-slate-800/90 space-y-3"
              >
                <Icon className="w-5 h-5 text-sky-400" />
                <h3 className="font-display text-base font-semibold text-white">{feat.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feat.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workflow Band */}
      <section id="workflow" className="border-y border-slate-800/80 bg-[#0C121D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Entrée véhicule', desc: 'Ticket numéroté, catégorie, options FCFA et mise en file FIFO.' },
              { step: '02', title: 'Affectation baie', desc: 'Suggestion compatible taille + équipement + compétences équipe.' },
              { step: '03', title: 'Suivi & qualité', desc: 'Chrono temps réel, contrôle qualité et réaffectation atomique.' },
              { step: '04', title: 'Encaissement', desc: 'Paiement FCFA, reçu client et clôture de caisse traçable.' },
            ].map((s) => (
              <div key={s.step} className="space-y-2 border-t border-slate-800 pt-4">
                <span className="font-mono text-xs text-sky-400">{s.step}</span>
                <h3 className="font-display text-base font-semibold text-white">{s.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">Tarification transparente</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
              Des forfaits pensés pour la Côte d’Ivoire
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Commencez avec 14 jours d’essai gratuit complet, sans engagement.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl bg-[#0F1623] border border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setCycle('MONTHLY')}
              className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                cycle === 'MONTHLY' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Mensuel
            </button>
            <button
              type="button"
              onClick={() => setCycle('YEARLY')}
              className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                cycle === 'YEARLY' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Annuel (-20%)
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {PLAN_ORDER.map((id) => {
            const plan = SAAS_PLANS[id];
            const monthlyShown = cycle === 'YEARLY' ? plan.yearlyMonthlyPriceXof : plan.monthlyPriceXof;
            return (
              <div
                key={id}
                className={`p-6 rounded-2xl border flex flex-col justify-between gap-6 ${
                  plan.highlighted
                    ? 'bg-[#101B2D] border-sky-500/70'
                    : 'bg-[#0F1623] border-slate-800/90'
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">{plan.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{plan.tagline}</p>
                  </div>
                  <div>
                    <p className="font-mono text-3xl font-bold tabular-nums text-white">
                      {formatXof(monthlyShown)}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {cycle === 'YEARLY'
                        ? `par mois · facturé ${formatXof(plan.yearlyTotalXof)} / an`
                        : 'par mois · sans engagement'}
                    </p>
                  </div>
                  <ul className="space-y-2.5 pt-2 border-t border-slate-800/80">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm text-slate-300">
                        <Check className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => void signInGoogle()}
                  className={`w-full min-h-[44px] rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                    plan.highlighted
                      ? 'bg-sky-600 hover:bg-sky-500 text-white'
                      : 'border border-slate-700 hover:border-slate-500 text-white'
                  }`}
                >
                  Démarrer l’essai gratuit
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 lg:pb-24 space-y-6">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center">
          Questions fréquentes
        </h2>
        <div className="divide-y divide-slate-800 border-y border-slate-800">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left text-sm font-medium text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-4 text-sm text-slate-400 leading-relaxed">{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070A10]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-4">
            <span className="font-display text-sm font-bold text-white">LavoFlow</span>
            <span>Gestion SaaS de stations de lavage · Abidjan</span>
          </div>
          <div className="flex items-center gap-4">
            <PWAInstallButton compact />
            <button type="button" onClick={() => setLegalDoc('terms')} className="hover:text-white cursor-pointer">
              CGU
            </button>
            <button type="button" onClick={() => setLegalDoc('privacy')} className="hover:text-white cursor-pointer">
              Confidentialité
            </button>
          </div>
        </div>
      </footer>

      <ModalSheet
        open={legalDoc !== null}
        onClose={() => setLegalDoc(null)}
        title={legalDoc === 'terms' ? 'Conditions Générales d’Utilisation' : 'Politique de confidentialité'}
      >
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {legalDoc === 'terms' ? (
            <>
              <p>
                LavoFlow est un logiciel SaaS multi-tenant permettant la gestion opérationnelle et
                financière des stations de lavage automobile.
              </p>
              <p>
                Chaque station dispose d’un espace de données isolé. Le propriétaire reste
                responsable des accès attribués à ses collaborateurs et de l’exactitude des
                encaissements enregistrés en FCFA.
              </p>
              <p>
                L’abonnement peut être résilié ou ajusté à tout moment depuis la section
                Abonnement. Les données peuvent être exportées au format CSV.
              </p>
            </>
          ) : (
            <>
              <p>
                Les données clients, tickets, paiements et journaux d’audit de chaque station sont
                strictement isolés et accessibles uniquement aux membres actifs autorisés de la
                station concernée.
              </p>
              <p>
                Les adresses e-mail des utilisateurs sont stockées de manière cloisonnée et ne sont
                jamais revendues ni partagées à des tiers.
              </p>
            </>
          )}
        </div>
      </ModalSheet>
    </div>
  );
}
