/** Bandeau du flux opérationnel en 4 étapes. */
export function AuthWorkflow() {
  return (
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
  );
}
