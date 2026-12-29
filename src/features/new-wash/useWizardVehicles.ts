import { useEffect, useState } from 'react';
import { listVehiclesByCustomer } from '../../services/crmRepository';
import type { Vehicle } from '../../types/domain';
import type { useNewWashForm } from './useNewWashForm';

type NewWashForm = ReturnType<typeof useNewWashForm>;

/**
 * Véhicules enregistrés du client sélectionné dans l'assistant (A6) :
 * chargement à la demande des véhicules du client « existant », et
 * handlers de sélection — choisir un véhicule remplit catégorie,
 * marque/modèle et immatriculation et lie la commande (vehicleId) ;
 * toute édition manuelle ultérieure d'un de ces champs annule le lien
 * (retour à la saisie libre). Échec de chargement = saisie libre.
 */
export function useWizardVehicles({
  form,
  activeStationId,
}: {
  form: NewWashForm;
  activeStationId: string | null;
}) {
  // Véhicules enregistrés du client sélectionné (A6) : chargement à la
  // demande, dégradation silencieuse (saisie libre) en cas d'échec.
  const [customerVehicles, setCustomerVehicles] = useState<Vehicle[]>([]);
  useEffect(() => {
    if (form.customerMode !== 'existing' || !form.selectedCustomerId || !activeStationId) {
      setCustomerVehicles([]);
      return;
    }
    let cancelled = false;
    void listVehiclesByCustomer(activeStationId, form.selectedCustomerId)
      .then((vs) => {
        if (!cancelled) setCustomerVehicles(vs);
      })
      .catch(() => {
        if (!cancelled) setCustomerVehicles([]);
      });
    return () => {
      cancelled = true;
    };
  }, [form.customerMode, form.selectedCustomerId, activeStationId]);

  // Sélection d'un véhicule enregistré : remplit catégorie, marque/modèle
  // et immatriculation, et lie la commande (vehicleId). Toute édition
  // manuelle ultérieure d'un de ces champs annule le lien (saisie libre).
  const clearVehicleSelection = () => form.setSelectedVehicleId('');
  const handleBrandModelChange = (value: string) => {
    form.setBrandModel(value);
    if (form.selectedVehicleId) clearVehicleSelection();
  };
  const handleRegistrationChange = (value: string) => {
    form.setRegistrationNumber(value);
    if (form.selectedVehicleId) clearVehicleSelection();
  };
  const handleVehicleCategoryChange = (id: string) => {
    form.setVehicleCategoryId(id);
    if (form.selectedVehicleId) clearVehicleSelection();
  };
  const handleCustomerModeChange = (mode: 'walkin' | 'existing' | 'new') => {
    form.setCustomerMode(mode);
    clearVehicleSelection();
  };
  const handleSelectedCustomerChange = (id: string) => {
    form.setSelectedCustomerId(id);
    clearVehicleSelection();
  };
  const handleSelectVehicle = (v: Vehicle) => {
    form.setSelectedVehicleId(v.id);
    form.setVehicleCategoryId(v.vehicleCategoryId);
    form.setRegistrationNumber(v.registrationNumber ?? '');
    form.setBrandModel(
      [v.color, v.brand, v.model].filter((x): x is string => Boolean(x)).join(' '),
    );
  };
  const handleNewVehicle = () => {
    clearVehicleSelection();
    form.setBrandModel('');
    form.setRegistrationNumber('');
  };
  return {
    customerVehicles,
    handleSelectVehicle,
    handleNewVehicle,
    handleBrandModelChange,
    handleRegistrationChange,
    handleVehicleCategoryChange,
    handleCustomerModeChange,
    handleSelectedCustomerChange,
  };
}
