import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { AuthFaq } from './AuthFaq';
import { AuthFeatures } from './AuthFeatures';
import { AuthFooter } from './AuthFooter';
import { AuthHero } from './AuthHero';
import { AuthNavbar } from './AuthNavbar';
import { AuthPricing } from './AuthPricing';
import { AuthWorkflow } from './AuthWorkflow';
import { LegalDocsModal } from './LegalDocsModal';

/**
 * Page publique (avant connexion) : présentation marketing de LavoFlow.
 * Chaque section est un composant dédié du même dossier (Phase 8) ;
 * seul l'état du document légal reste ici.
 */
export function AuthScreen() {
  const { signInGoogle, authError, pendingInviteCode } = useAuth();
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null);
  const signIn = () => void signInGoogle();

  return (
    <div className="min-h-screen bg-[#090D14] text-slate-100">
      <AuthNavbar onSignIn={signIn} />
      <AuthHero pendingInviteCode={pendingInviteCode} authError={authError} onSignIn={signIn} />
      <AuthFeatures />
      <AuthWorkflow />
      <AuthPricing onSignIn={signIn} />
      <AuthFaq />
      <AuthFooter onOpenLegal={setLegalDoc} />
      <LegalDocsModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}
