import { vehicleDisplayLabel } from '../../lib/vehicleLabel';
import type { Customer, Vehicle, VehicleCategory } from '../../types/domain';

export type CustomerMode = 'walkin' | 'existing' | 'new';

interface WizardStep1Props {
  activeVehCats: VehicleCategory[];
  effVehCatId: string;
  onSelectVehicleCategory: (id: string) => void;
  brandModel: string;
  onBrandModelChange: (value: string) => void;
  registrationNumber: string;
  onRegistrationChange: (value: string) => void;
  customerMode: CustomerMode;
  onCustomerModeChange: (mode: CustomerMode) => void;
  customers: Customer[];
  selectedCustomerId: string;
  onSelectedCustomerChange: (id: string) => void;
  customerName: string;
  onCustomerNameChange: (value: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (value: string) => void;
  customerVehicles: Vehicle[];
  selectedVehicleId: string;
  onSelectVehicle: (vehicle: Vehicle) => void;
  onNewVehicle: () => void;
}

/** Étape 1 : catégorie de véhicule, marque/modèle, immatriculation, client. */
export function WizardStep1({
  activeVehCats,
  effVehCatId,
  onSelectVehicleCategory,
  brandModel,
  onBrandModelChange,
  registrationNumber,
  onRegistrationChange,
  customerMode,
  onCustomerModeChange,
  customers,
  selectedCustomerId,
  onSelectedCustomerChange,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  customerVehicles,
  selectedVehicleId,
  onSelectVehicle,
  onNewVehicle,
}: WizardStep1Props) {
  return (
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
                onClick={() => onSelectVehicleCategory(cat.id)}
                className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D14] text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="w-6 h-6 rounded-md object-cover shrink-0"
                    />
                  ) : cat.icon ? (
                    <span className="text-base leading-none shrink-0">{cat.icon}</span>
                  ) : null}
                  <p className="text-sm font-semibold truncate">{cat.name}</p>
                </div>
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
            onChange={(e) => onBrandModelChange(e.target.value)}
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
            onChange={(e) => onRegistrationChange(e.target.value.toUpperCase())}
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
              onClick={() => onCustomerModeChange(m.id as 'walkin' | 'existing' | 'new')}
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
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Nom du client"
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => onCustomerPhoneChange(e.target.value)}
              placeholder="Téléphone (+225…)"
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        )}

        {customerMode === 'existing' && (
          <>
            <select
              value={selectedCustomerId}
              onChange={(e) => onSelectedCustomerChange(e.target.value)}
              className="mt-3 w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="">Sélectionner un client…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName || ''} {c.phone ? `· ${c.phone}` : ''}
                </option>
              ))}
            </select>

            {selectedCustomerId && (
              <div className="mt-3 space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Véhicule du client</p>
                {customerVehicles.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {customerVehicles.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onSelectVehicle(v)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-full border text-xs transition-colors cursor-pointer ${
                          v.id === selectedVehicleId
                            ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D14] text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        {vehicleDisplayLabel(v)}
                        {v.registrationNumber ? (
                          <span className="font-mono opacity-80"> · {v.registrationNumber}</span>
                        ) : null}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={onNewVehicle}
                      className={`min-h-[36px] px-3 py-1.5 rounded-full border text-xs transition-colors cursor-pointer ${
                        selectedVehicleId === ''
                          ? 'border-sky-500 bg-sky-500/10 text-sky-700 dark:text-sky-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D14] text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      + Nouveau véhicule
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Aucun véhicule enregistré pour ce client — saisissez-le ci-dessous (catégorie, marque/modèle, immatriculation).
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
