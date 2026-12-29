import { formatDateTime, formatXof } from '../../lib/format';
import { ORDER_STATUS_META } from '../../services/washWorkflowService';
import type { Customer, VehicleCategory, WashOrder } from '../../types/domain';
import { CustomerVehiclesSection } from './CustomerVehiclesSection';

interface CustomerDetailPanelProps {
  customer: Customer | null;
  orders: WashOrder[];
  onOpenOrder: (orderId: string) => void;
  stationId: string | null;
  vehicleCategories: VehicleCategory[];
  canManageVehicles: boolean;
  onToast: (msg: string) => void;
}

/** Fiche du client sélectionné et historique de ses lavages. */
export function CustomerDetailPanel({
  customer,
  orders,
  onOpenOrder,
  stationId,
  vehicleCategories,
  canManageVehicles,
  onToast,
}: CustomerDetailPanelProps) {
  return (
    <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 h-fit">
      {customer ? (
        <div className="space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {customer.firstName} {customer.lastName || ''}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {customer.phone || '—'} {customer.email ? `· ${customer.email}` : ''}
            </p>
            {customer.notes && (
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                {customer.notes}
              </p>
            )}
          </div>

          <CustomerVehiclesSection
            stationId={stationId}
            customerId={customer.id}
            vehicleCategories={vehicleCategories}
            canManage={canManageVehicles}
            onToast={onToast}
          />

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 mb-2">
              Historique des lavages ({orders.length})
            </p>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {orders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => onOpenOrder(ord.id)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] text-left text-xs flex justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-medium text-slate-900 dark:text-white">
                      {ord.ticketNumber} · {ord.vehicleLabel}
                    </p>
                    <p className="text-slate-500">
                      {formatDateTime(ord.arrivalAtMs)} · {ORDER_STATUS_META[ord.status].label}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-semibold shrink-0">
                    {formatXof(ord.totalXof)}
                  </span>
                </button>
              ))}
              {orders.length === 0 && (
                <p className="text-xs text-slate-500">Aucun passage enregistré.</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500 text-center py-6">
          Sélectionnez un client pour consulter son historique.
        </p>
      )}
    </div>
  );
}
