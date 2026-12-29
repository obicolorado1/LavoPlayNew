import { ModalSheet } from '../../components/ui/ModalSheet';

interface LegalDocsModalProps {
  doc: 'terms' | 'privacy' | null;
  onClose: () => void;
}

/** CGU et politique de confidentialité (textes courts embarqués). */
export function LegalDocsModal({ doc, onClose }: LegalDocsModalProps) {
  return (
    <ModalSheet
      open={doc !== null}
      onClose={onClose}
      title={doc === 'terms' ? 'Conditions Générales d’Utilisation' : 'Politique de confidentialité'}
    >
      <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        {doc === 'terms' ? (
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
  );
}
