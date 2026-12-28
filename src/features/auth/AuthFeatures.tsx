import { BarChart3, GitBranch, ShieldCheck, Smartphone, Users, Wallet } from 'lucide-react';

/** Capacités clés de la plateforme (grille marketing statique). */
export function AuthFeatures() {
  return (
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
  );
}
