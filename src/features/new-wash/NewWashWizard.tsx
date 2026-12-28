import { ArrowLeft, Check, WifiOff } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { makeId } from '../../lib/firebase';
import { formatDuration, formatXof } from '../../lib/format';
import { offlineDb } from '../../lib/offlineDb';
import { resolveServicePrice } from '../../services/catalogRepository';
import { createWashOrderAtomic } from '../../services/operationsRepository';
import type { OrderServiceSnapshot, PriorityLevel, ServicePackage } from '../../types/domain';

interface NewWashWizardProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (ticketInfo: string) => void;
}

export function NewWashWizard({ open, onClose, onCreated }: NewWashWizardProps) {
  const { user, actorDisplayName, activeStationId } = useAuth();
  const {
    vehicleCategories,
    serviceCategories,
    services,
    packages,
    customers,
    refreshPendingDrafts,
  } = useStationData();
  const isOnline = useOnlineStatus();

  const activeVehCats = useMemo(() => vehicleCategories.filter((c) => c.isActive), [vehicleCategories]);
  const activeSrvCats = useMemo(() => serviceCategories.filter((c) => c.isActive), [serviceCategories]);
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
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedOptionKeys, setSelectedOptionKeys] = useState<string[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState('');
  const [activeCatFilter, setActiveCatFilter] = useState('all');
  const [discountXof, setDiscountXof] = useState(0);
  const [priority, setPriority] = useState<PriorityLevel>('NORMAL');
  const [priorityReason, setPriorityReason] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const idempotencyKeyRef = useRef<string>(makeId('draft'));

  const effVehCatId = vehicleCategoryId || activeVehCats[1]?.id || activeVehCats[0]?.id || '';
  const effVehCat = activeVehCats.find((c) => c.id === effVehCatId);

  const snapshots = useMemo<OrderServiceSnapshot[]>(() => {
    const chosenServices = activeServices.filter((s) => selectedServiceIds.includes(s.id));
    return chosenServices.map((srv) => {
      const cat = serviceCategories.find((c) => c.id === srv.categoryId);
      const unitPrice = resolveServicePrice(srv, effVehCatId);
      const chosenOpts = (srv.options ?? []).filter((o) =>
        selectedOptionKeys.includes(`${srv.id}:${o.id}`),
      );
      const optsPrice = chosenOpts.reduce((sum, o) => sum + o.additionalPriceXof, 0);
      const optsDur = chosenOpts.reduce((sum, o) => sum + o.additionalDurationMinutes, 0);
      return {
        serviceId: srv.id,
        categoryId: srv.categoryId,
        serviceName: srv.name,
        categoryName: cat?.name || 'Service',
        unitPriceXof: unitPrice,
        durationMinutes: srv.estimatedDurationMinutes + optsDur,
        requiredTeamSizeMin: srv.requiredTeamSizeMin,
        requiredTeamSizeMax: srv.requiredTeamSizeMax,
        options: chosenOpts.map((o) => ({
          name: o.name,
          additionalPriceXof: o.additionalPriceXof,
          additionalDurationMinutes: o.additionalDurationMinutes,
        })),
        subtotalXof: unitPrice + optsPrice,
      };
    });
  }, [activeServices, selectedServiceIds, serviceCategories, effVehCatId, selectedOptionKeys]);

  const pkgDiscount = useMemo(() => {
    if (!selectedPackageId) return 0;
    const pkg = activePackages.find((p) => p.id === selectedPackageId);
    if (!pkg) return 0;
    const sumIncluded = snapshots
      .filter((s) => pkg.serviceIds.includes(s.serviceId))
      .reduce((sum, s) => sum + s.unitPriceXof, 0);
    return Math.max(0, sumIncluded - pkg.priceXof);
  }, [selectedPackageId, activePackages, snapshots]);

  const subtotalXof = snapshots.reduce((sum, s) => sum + s.subtotalXof, 0);
  const totalDiscount = Math.min(subtotalXof, Math.max(0, discountXof) + pkgDiscount);
  const totalXof = Math.max(0, subtotalXof - totalDiscount);
  const estimatedDurationMinutes = Math.max(
    10,
    snapshots.reduce((sum, s) => sum + s.durationMinutes, 0),
  );

  const toggleService = (id: string) => {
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
    setSelectedPackageId(pkg.id);
    setSelectedServiceIds(pkg.serviceIds.filter((sid) => activeServices.some((s) => s.id === sid)));
  };

  const toggleOption = (srvId: string, optId: string) => {
    const key = `${srvId}:${optId}`;
    setSelectedOptionKeys((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key],
    );
  };

  const resetAndClose = () => {
    setStep(1);
    setCustomerMode('walkin');
    setSelectedCustomerId('');
    setCustomerName('');
    setCustomerPhone('');
    setRegistrationNumber('');
    setBrandModel('');
    setSelectedServiceIds([]);
    setSelectedOptionKeys([]);
    setSelectedPackageId('');
    setDiscountXof(0);
    setPriority('NORMAL');
    setPriorityReason('');
    setNotes('');
    setError('');
    idempotencyKeyRef.current = makeId('draft');
    onClose();
  };

  const handleSubmit = async () => {
    if (!user || !activeStationId || !effVehCat) {
      setError('Sélectionnez une catégorie de véhicule.');
      return;
    }
    if (snapshots.length === 0) {
      setError('Sélectionnez au moins une prestation.');
      return;
    }
    setSubmitting(true);
    setError('');
    const vehicleLabel = brandModel.trim() || effVehCat.name;
    const custName =
      customerMode === 'existing'
        ? customers.find((c) => c.id === selectedCustomerId)?.firstName || 'Client'
        : customerName.trim() || 'Client de passage';
    const custPhone =
      customerMode === 'existing'
        ? customers.find((c) => c.id === selectedCustomerId)?.phone || ''
        : customerPhone.trim();

    const idempotencyKey = idempotencyKeyRef.current;

    try {
      if (!isOnline) {
        await offlineDb.pendingDrafts.put({
          idempotencyKey,
          stationId: activeStationId,
          customerId: customerMode === 'existing' ? selectedCustomerId : undefined,
          customerName: custName,
          customerPhone: custPhone,
          vehicleCategoryId: effVehCat.id,
          vehicleCategoryName: effVehCat.name,
          vehicleLabel,
          registrationNumber: registrationNumber.trim().toUpperCase(),
          priority,
          priorityReason: priorityReason.trim(),
          servicesSnapshot: snapshots,
          subtotalXof,
          discountXof: totalDiscount,
          totalXof,
          estimatedDurationMinutes,
          notes: notes.trim(),
          createdByName: actorDisplayName,
          createdAtMs: Date.now(),
          syncStatus: 'PENDING',
          attempts: 0,
        });
        await refreshPendingDrafts();
        onCreated?.('Brouillon enregistré hors ligne (synchronisation en attente).');
        resetAndClose();
        return;
      }

      const res = await createWashOrderAtomic({
        stationId: activeStationId,
        userId: user.uid,
        userName: actorDisplayName,
        customerId: customerMode === 'existing' ? selectedCustomerId : undefined,
        customerName: custName,
        customerPhone: custPhone,
        vehicleCategoryId: effVehCat.id,
        vehicleCategoryName: effVehCat.name,
        vehicleLabel,
        registrationNumber: registrationNumber.trim().toUpperCase(),
        priority,
        priorityReason: priorityReason.trim(),
        servicesSnapshot: snapshots,
        subtotalXof,
        discountXof: totalDiscount,
        totalXof,
        estimatedDurationMinutes,
        notes: notes.trim(),
        clientIdempotencyKey: idempotencyKey,
      });
      onCreated?.(
        res.deduplicated
          ? `Ticket ${res.ticketNumber} déjà enregistré (doublon évité).`
          : `Ticket ${res.ticketNumber} ajouté en file (séquence #${res.queueSequence}).`,
      );
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création du ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredServices =
    activeCatFilter === 'all'
      ? activeServices
      : activeServices.filter((s) => s.categoryId === activeCatFilter);

  const footer = (
    <div className="flex items-center justify-between gap-3">
      {step > 1 ? (
        <button
          type="button"
          onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
          className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour</span>
        </button>
      ) : (
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Étape {step}/3
        </div>
      )}

      {step < 3 ? (
        <button
          type="button"
          onClick={() => {
            if (step === 1 && !effVehCat) {
              setError('Créez d’abord une catégorie de véhicule.');
              return;
            }
            if (step === 2 && snapshots.length === 0) {
              setError('Choisissez au moins une prestation ou un forfait.');
              return;
            }
            setError('');
            setStep((s) => (s === 1 ? 2 : 3));
          }}
          className="min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
        >
          Continuer · {formatXof(totalXof)}
        </button>
      ) : (
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleSubmit()}
          className="min-h-[44px] px-6 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          {!isOnline && <WifiOff className="w-4 h-4" />}
          <span>{submitting ? 'Validation…' : isOnline ? 'Valider l’entrée en file' : 'Enregistrer hors ligne'}</span>
        </button>
      )}
    </div>
  );

  return (
    <ModalSheet
      open={open}
      onClose={resetAndClose}
      title="Nouveau lavage"
      subtitle={
        step === 1
          ? 'Client & véhicule'
          : step === 2
            ? 'Prestations, options et forfaits'
            : 'Récapitulatif et priorité'
      }
      maxWidthClass="max-w-2xl"
      footer={footer}
    >
      <div className="space-y-5">
        {/* Progress bar */}
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1 rounded-full transition-colors ${
                step >= n ? 'bg-sky-500' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Catégorie de véhicule
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {activeVehCats.map((cat) => {
                  const selected = cat.id === effVehCatId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setVehicleCategoryId(cat.id)}
                      className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D14] text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <p className="text-sm font-semibold truncate">{cat.name}</p>
                      <p className="text-[11px] opacity-70">Gabarit {cat.sizeClass}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Marque &amp; modèle
                </span>
                <input
                  type="text"
                  value={brandModel}
                  onChange={(e) => setBrandModel(e.target.value)}
                  placeholder="Ex : Toyota RAV4 gris"
                  className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Immatriculation (facultatif)
                </span>
                <input
                  type="text"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value.toUpperCase())}
                  placeholder="Ex : AA-452-CI"
                  className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </label>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Client</p>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#090D14]">
                {[
                  { id: 'walkin', label: 'De passage' },
                  { id: 'new', label: 'Nouveau' },
                  { id: 'existing', label: 'Existant' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCustomerMode(m.id as 'walkin' | 'existing' | 'new')}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      customerMode === m.id
                        ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {customerMode === 'new' && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nom du client"
                    className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Téléphone (+225…)"
                    className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              )}

              {customerMode === 'existing' && (
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="mt-3 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="">Sélectionner un client…</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firstName} {c.lastName || ''} {c.phone ? `· ${c.phone}` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            {activePackages.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Forfaits recommandés
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {activePackages.map((pkg) => {
                    const active = selectedPackageId === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => applyPackage(pkg)}
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-sky-500 bg-sky-500/10'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D14]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {pkg.name}
                          </span>
                          <span className="text-xs font-mono tabular-nums font-semibold text-sky-600 dark:text-sky-400 shrink-0">
                            {formatXof(pkg.priceXof)}
                          </span>
                        </div>
                        {pkg.description && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {pkg.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setActiveCatFilter('all')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCatFilter === 'all'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Toutes
              </button>
              {activeSrvCats.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCatFilter(cat.id)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCatFilter === cat.id
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filteredServices.map((srv) => {
                const selected = selectedServiceIds.includes(srv.id);
                const price = resolveServicePrice(srv, effVehCatId);
                return (
                  <div
                    key={srv.id}
                    className={`rounded-xl border transition-colors ${
                      selected
                        ? 'border-sky-500 bg-sky-500/8'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D14]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleService(srv.id)}
                      className="w-full p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border inline-flex items-center justify-center shrink-0 ${
                            selected
                              ? 'border-sky-500 bg-sky-500 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {srv.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {formatDuration(srv.estimatedDurationMinutes)} · {srv.requiredTeamSizeMin}
                            {srv.requiredTeamSizeMax > srv.requiredTeamSizeMin
                              ? `–${srv.requiredTeamSizeMax}`
                              : ''}{' '}
                            laveur(s)
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                        {formatXof(price)}
                      </span>
                    </button>

                    {selected && srv.options && srv.options.length > 0 && (
                      <div className="px-4 pb-3 pt-1 flex flex-wrap gap-2 border-t border-sky-500/20">
                        {srv.options.map((opt) => {
                          const optSelected = selectedOptionKeys.includes(`${srv.id}:${opt.id}`);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => toggleOption(srv.id, opt.id)}
                              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                                optSelected
                                  ? 'border-sky-500 bg-sky-600 text-white'
                                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              + {opt.name} ({formatXof(opt.additionalPriceXof)})
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Véhicule</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {brandModel || effVehCat?.name} · {registrationNumber || 'Sans plaque'}
                </span>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 space-y-1.5">
                {snapshots.map((s) => (
                  <div key={s.serviceId} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300 truncate pr-2">
                      {s.serviceName}
                      {s.options.length > 0 ? ` (+${s.options.map((o) => o.name).join(', ')})` : ''}
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                      {formatXof(s.subtotalXof)}
                    </span>
                  </div>
                ))}
              </div>
              {pkgDiscount > 0 && (
                <div className="flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400">
                  <span>Avantage forfait</span>
                  <span className="font-mono tabular-nums">-{formatXof(pkgDiscount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 dark:border-slate-800">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Total · ~{formatDuration(estimatedDurationMinutes)}
                </span>
                <span className="text-lg font-mono tabular-nums font-bold text-sky-600 dark:text-sky-400">
                  {formatXof(totalXof)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Remise (FCFA)
                </span>
                <input
                  type="number"
                  min={0}
                  max={subtotalXof}
                  step={500}
                  value={discountXof}
                  onChange={(e) => setDiscountXof(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </label>

              <div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Priorité d’entrée
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(['NORMAL', 'PRIORITY', 'URGENT'] as PriorityLevel[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`min-h-[44px] rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                        priority === p
                          ? p === 'URGENT'
                            ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            : p === 'PRIORITY'
                              ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {p === 'NORMAL' ? 'Normale' : p === 'PRIORITY' ? 'Prioritaire' : 'Urgente'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {priority !== 'NORMAL' && (
              <input
                type="text"
                value={priorityReason}
                onChange={(e) => setPriorityReason(e.target.value)}
                placeholder="Motif de priorité (obligatoire pour l’historique)"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            )}

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Consignes particulières (rayure existante, coffre fragile…)"
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
            />
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
