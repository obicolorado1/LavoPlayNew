import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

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

/** Questions fréquentes en accordéon animé. */
export function AuthFaq() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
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
  );
}
