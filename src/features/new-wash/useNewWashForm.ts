import { useMemo, useRef, useState } from 'react';
import { useStationData } from '../../context/StationDataContext';
import { makeId } from '../../lib/firebase';
import {
  isPackageCompatibleWithVehicleCategory,
  isServiceCompatibleWithVehicleCategory,
} from '../../services/pricingService';
import type { PriorityLevel, ServicePackage } from '../../types/domain';

/**
 * Formulaire du wizard « Nouveau lavage » (Phase 8) : catalogue actif,
 * états de saisie, bascules prestation/forfait/option et réinitialisation.
 * Les calculs de prix et la soumission vivent dans `useNewWashWizard`.
 */
export function useNewWashForm({ onClose }: { onClose: () => void }) {
  const { vehicleCategories, services, packages } = useStationData();

  const activeVehCats = useMemo(
    () => vehicleCategories.filter((c) => c.isActive),
    [vehicleCategories],
  );
  const activeServices = useMemo(() => services.filter((s) => s.isActive), [services]);
  const activePackages = useMemo(() => packages.filter((p) => p.isActive), [packages]);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [customerMode, setCustomerMode] = useState<'walkin' | 'existing' | 'new'>('walkin');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [vehicleCategoryId, setVehicleCategoryId] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [brandModel, setBrandModel] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedOptionKeys, setSelectedOptionKeys] = useState<string[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [activeCatFilter, setActiveCatFilter] = useState('all');
  const [discountXof, setDiscountXof] = useState(0);
  const [priority, setPriority] = useState<PriorityLevel>('NORMAL');
  const [priorityReason, setPriorityReason] = useState('');
  const [notes, setNotes] = useState('');
  const idempotencyKeyRef = useRef<string>(makeId('draft'));

  const effVehCatId = vehicleCategoryId || activeVehCats[1]?.id || activeVehCats[0]?.id || '';
  const effVehCat = activeVehCats.find((c) => c.id === effVehCatId);

  const toggleService = (id: string) => {
    const srv = activeServices.find((s) => s.id === id);
    if (
      srv &&
      !isServiceCompatibleWithVehicleCategory(srv.compatibleVehicleCategoryIds, effVehCatId)
    ) {
      return;
    }
    setSelectedPackageId('');
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const applyPackage = (pkg: ServicePackage) => {
    if (selectedPackageId === pkg.id) {
      setSelectedPackageId('');
      setSelectedServiceIds([]);
      return;
    }
    if (!isPackageCompatibleWithVehicleCategory(pkg, activeServices, effVehCatId)) return;
    setSelectedPackageId(pkg.id);
    setSelectedServiceIds(pkg.serviceIds.filter((sid) => activeServices.some((s) => s.id === sid)));
  };

  const toggleOption = (srvId: string, optId: string) => {
    const key = `${srvId}:${optId}`;
    setSelectedOptionKeys((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key],
    );
  };

  // Réinitialise la saisie (la catégorie de véhicule et le filtre de
  // catégorie sont volontairement conservés, comme avant le découpage).
  const resetForm = () => {
    setStep(1);
    setCustomerMode('walkin');
    setSelectedCustomerId('');
    setCustomerName('');
    setCustomerPhone('');
    setRegistrationNumber('');
    setBrandModel('');
    setSelectedVehicleId('');
    setSelectedServiceIds([]);
    setSelectedOptionKeys([]);
    setSelectedPackageId('');
    setDiscountXof(0);
    setPriority('NORMAL');
    setPriorityReason('');
    setNotes('');
    idempotencyKeyRef.current = makeId('draft');
  };

  const resetAndClose = () => {
    resetForm();
    onClose();
  };

  return {
    activeVehCats,
    activeServices,
    activePackages,
    step,
    setStep,
    customerMode,
    setCustomerMode,
    selectedCustomerId,
    setSelectedCustomerId,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    vehicleCategoryId,
    setVehicleCategoryId,
    registrationNumber,
    setRegistrationNumber,
    brandModel,
    setBrandModel,
    selectedVehicleId,
    setSelectedVehicleId,
    selectedServiceIds,
    selectedOptionKeys,
    selectedPackageId,
    activeCatFilter,
    setActiveCatFilter,
    discountXof,
    setDiscountXof,
    priority,
    setPriority,
    priorityReason,
    setPriorityReason,
    notes,
    setNotes,
    idempotencyKeyRef,
    effVehCatId,
    effVehCat,
    toggleService,
    applyPackage,
    toggleOption,
    resetForm,
    resetAndClose,
  };
}
