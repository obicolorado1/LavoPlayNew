import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { buildOrderSnapshots, computePackageDiscount } from '../../services/pricingService';
import type { OrderServiceSnapshot } from '../../types/domain';
import { createVehicleIfAbsent } from '../../services/crmRepository';
import { submitWashOrder } from './submitNewWashDraft';
import { useNewWashForm } from './useNewWashForm';
import { useWizardVehicles } from './useWizardVehicles';

/**
 * Logique du wizard « Nouveau lavage » (Phase 8) : compose le formulaire
 * (`useNewWashForm`), les calculs de prix figés, la navigation entre
 * étapes et la soumission (`submitNewWashDraft`, en ligne ou brouillon
 * hors ligne). L'affichage est découpé en WizardStep1/2/3 + WizardFooter.
 */
export function useNewWashWizard({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: ((ticketInfo: string) => void) | undefined;
}) {
  const { user, actorDisplayName, activeStationId } = useAuth();
  const { serviceCategories, customers, refreshPendingDrafts } = useStationData();
  const isOnline = useOnlineStatus();
  const form = useNewWashForm({ onClose });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const {
    customerVehicles,
    handleSelectVehicle,
    handleNewVehicle,
    handleBrandModelChange,
    handleRegistrationChange,
    handleVehicleCategoryChange,
    handleCustomerModeChange,
    handleSelectedCustomerChange,
  } = useWizardVehicles({ form, activeStationId });
  const activeSrvCats = useMemo(
    () => serviceCategories.filter((c) => c.isActive),
    [serviceCategories],
  );

  const snapshots = useMemo<OrderServiceSnapshot[]>(() => {
    const chosenServices = form.activeServices.filter((s) =>
      form.selectedServiceIds.includes(s.id),
    );
    return buildOrderSnapshots({
      selectedServices: chosenServices,
      serviceCategories,
      vehicleCategoryId: form.effVehCatId,
      selectedOptionKeys: form.selectedOptionKeys,
    });
  }, [
    form.activeServices,
    form.selectedServiceIds,
    serviceCategories,
    form.effVehCatId,
    form.selectedOptionKeys,
  ]);

  const pkgDiscount = useMemo(() => {
    if (!form.selectedPackageId) return 0;
    const pkg = form.activePackages.find((p) => p.id === form.selectedPackageId);
    if (!pkg) return 0;
    return computePackageDiscount(snapshots, pkg);
  }, [form.selectedPackageId, form.activePackages, snapshots]);

  const subtotalXof = snapshots.reduce((sum, s) => sum + s.subtotalXof, 0);
  const totalDiscount = Math.min(subtotalXof, Math.max(0, form.discountXof) + pkgDiscount);
  const totalXof = Math.max(0, subtotalXof - totalDiscount);
  const estimatedDurationMinutes = Math.max(
    10,
    snapshots.reduce((sum, s) => sum + s.durationMinutes, 0),
  );

  const filteredServices =
    form.activeCatFilter === 'all'
      ? form.activeServices
      : form.activeServices.filter((s) => s.categoryId === form.activeCatFilter);

  const resetAndClose = () => {
    setError('');
    form.resetAndClose();
  };

  const handleSubmit = async () => {
    if (!user || !activeStationId || !form.effVehCat) {
      setError('Sélectionnez une catégorie de véhicule.');
      return;
    }
    if (snapshots.length === 0) {
      setError('Sélectionnez au moins une prestation.');
      return;
    }
    setSubmitting(true);
    setError('');
    const vehicleLabel = form.brandModel.trim() || form.effVehCat.name;
    const custName =
      form.customerMode === 'existing'
        ? customers.find((c) => c.id === form.selectedCustomerId)?.firstName || 'Client'
        : form.customerName.trim() || 'Client de passage';
    const custPhone =
      form.customerMode === 'existing'
        ? customers.find((c) => c.id === form.selectedCustomerId)?.phone || ''
        : form.customerPhone.trim();
    try {
      const res = await submitWashOrder({
        isOnline,
        idempotencyKey: form.idempotencyKeyRef.current,
        stationId: activeStationId,
        userId: user.uid,
        userName: actorDisplayName,
        customerId: form.customerMode === 'existing' ? form.selectedCustomerId : undefined,
        customerName: custName,
        customerPhone: custPhone,
        vehicleCategoryId: form.effVehCat.id,
        vehicleCategoryName: form.effVehCat.name,
        vehicleLabel,
        vehicleId: form.selectedVehicleId || undefined,
        registrationNumber: form.registrationNumber.trim().toUpperCase(),
        priority: form.priority,
        priorityReason: form.priorityReason.trim(),
        servicesSnapshot: snapshots,
        subtotalXof,
        discountXof: totalDiscount,
        totalXof,
        estimatedDurationMinutes,
        notes: form.notes.trim(),
        refreshPendingDrafts,
      });
      if (res.kind === 'offline-draft') {
        onCreated?.('Brouillon enregistré hors ligne (synchronisation en attente).');
      } else {
        // A6 finitions : client existant + véhicule saisi librement ->
        // on enregistre le véhicule pour la prochaine fois (best-effort).
        let vehicleNote = '';
        if (
          !res.deduplicated &&
          form.customerMode === 'existing' &&
          !form.selectedVehicleId &&
          activeStationId &&
          (form.brandModel.trim() || form.registrationNumber.trim())
        ) {
          try {
            const createdVehicle = await createVehicleIfAbsent(activeStationId, {
              customerId: form.selectedCustomerId,
              vehicleCategoryId: form.effVehCat.id,
              registrationNumber: form.registrationNumber,
              brand: form.brandModel.trim(),
            });
            if (createdVehicle) vehicleNote = ' · véhicule enregistré';
          } catch {
            // Best-effort : la commande est déjà créée côté serveur.
          }
        }
        onCreated?.(
          (res.deduplicated
            ? `Ticket ${res.ticketNumber} déjà enregistré (doublon évité).`
            : `Ticket ${res.ticketNumber} ajouté en file (séquence #${res.queueSequence}).`) +
            vehicleNote,
        );
      }
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création du ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => form.setStep((s) => (s === 3 ? 2 : 1));

  const handleNext = () => {
    if (form.step === 1 && !form.effVehCat) {
      setError('Créez d’abord une catégorie de véhicule.');
      return;
    }
    if (form.step === 2 && snapshots.length === 0) {
      setError('Choisissez au moins une prestation ou un forfait.');
      return;
    }
    setError('');
    form.setStep((s) => (s === 1 ? 2 : 3));
  };

  return {
    ...form,
    setBrandModel: handleBrandModelChange,
    setRegistrationNumber: handleRegistrationChange,
    setVehicleCategoryId: handleVehicleCategoryChange,
    setCustomerMode: handleCustomerModeChange,
    setSelectedCustomerId: handleSelectedCustomerChange,
    customerVehicles,
    handleSelectVehicle,
    handleNewVehicle,
    resetAndClose,
    customers,
    isOnline,
    submitting,
    error,
    totalXof,
    subtotalXof,
    pkgDiscount,
    estimatedDurationMinutes,
    snapshots,
    effVehCatName: form.effVehCat?.name,
    activeSrvCats,
    filteredServices,
    handleBack,
    handleNext,
    handleSubmit,
  };
}
