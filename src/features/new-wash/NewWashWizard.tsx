import { ModalSheet } from '../../components/ui/ModalSheet';
import { useNewWashWizard } from './useNewWashWizard';
import { WizardFooter } from './WizardFooter';
import { WizardStep1 } from './WizardStep1';
import { WizardStep2 } from './WizardStep2';
import { WizardStep3 } from './WizardStep3';

interface NewWashWizardProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (ticketInfo: string) => void;
}

/**
 * Assistant « Nouveau lavage » en 3 étapes (client/véhicule, prestations,
 * récapitulatif). État et soumission : `useNewWashWizard` ; affichage :
 * `WizardStep1/2/3` + `WizardFooter` (Phase 8).
 */
export function NewWashWizard({ open, onClose, onCreated }: NewWashWizardProps) {
  const w = useNewWashWizard({ onClose, onCreated });

  return (
    <ModalSheet
      open={open}
      onClose={w.resetAndClose}
      title="Nouveau lavage"
      subtitle={
        w.step === 1
          ? 'Client & véhicule'
          : w.step === 2
            ? 'Prestations, options et forfaits'
            : 'Récapitulatif et priorité'
      }
      maxWidthClass="max-w-2xl"
      footer={
        <WizardFooter
          step={w.step}
          totalXof={w.totalXof}
          submitting={w.submitting}
          isOnline={w.isOnline}
          onBack={w.handleBack}
          onNext={w.handleNext}
          onSubmit={w.handleSubmit}
        />
      }
    >
      <div className="space-y-5">
        {/* Progress bar */}
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1 rounded-full transition-colors ${
                w.step >= n ? 'bg-sky-500' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {w.step === 1 && (
          <WizardStep1
            activeVehCats={w.activeVehCats}
            effVehCatId={w.effVehCatId}
            onSelectVehicleCategory={w.setVehicleCategoryId}
            brandModel={w.brandModel}
            onBrandModelChange={w.setBrandModel}
            registrationNumber={w.registrationNumber}
            onRegistrationChange={w.setRegistrationNumber}
            customerMode={w.customerMode}
            onCustomerModeChange={w.setCustomerMode}
            customers={w.customers}
            selectedCustomerId={w.selectedCustomerId}
            onSelectedCustomerChange={w.setSelectedCustomerId}
            customerName={w.customerName}
            onCustomerNameChange={w.setCustomerName}
            customerPhone={w.customerPhone}
            onCustomerPhoneChange={w.setCustomerPhone}
            customerVehicles={w.customerVehicles}
            selectedVehicleId={w.selectedVehicleId}
            onSelectVehicle={w.handleSelectVehicle}
            onNewVehicle={w.handleNewVehicle}
          />
        )}

        {w.step === 2 && (
          <WizardStep2
            activePackages={w.activePackages}
            selectedPackageId={w.selectedPackageId}
            onApplyPackage={w.applyPackage}
            activeSrvCats={w.activeSrvCats}
            activeCatFilter={w.activeCatFilter}
            onCatFilterChange={w.setActiveCatFilter}
            filteredServices={w.filteredServices}
            selectedServiceIds={w.selectedServiceIds}
            effVehCatId={w.effVehCatId}
            effVehCatName={w.effVehCatName}
            onToggleService={w.toggleService}
            selectedOptionKeys={w.selectedOptionKeys}
            onToggleOption={w.toggleOption}
          />
        )}

        {w.step === 3 && (
          <WizardStep3
            brandModel={w.brandModel}
            effVehCatName={w.effVehCatName}
            registrationNumber={w.registrationNumber}
            snapshots={w.snapshots}
            pkgDiscount={w.pkgDiscount}
            estimatedDurationMinutes={w.estimatedDurationMinutes}
            totalXof={w.totalXof}
            subtotalXof={w.subtotalXof}
            discountXof={w.discountXof}
            onDiscountChange={w.setDiscountXof}
            priority={w.priority}
            onPriorityChange={w.setPriority}
            priorityReason={w.priorityReason}
            onPriorityReasonChange={w.setPriorityReason}
            notes={w.notes}
            onNotesChange={w.setNotes}
          />
        )}

        {w.error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
            {w.error}
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
