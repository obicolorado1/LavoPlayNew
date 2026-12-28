import { Plus, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ModalSheet } from '../../components/ui/ModalSheet';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { formatDateTime, formatXof } from '../../lib/format';
import { saveCustomer } from '../../services/crmRepository';
import { ORDER_STATUS_META } from '../../services/washWorkflowService';
import type { Customer } from '../../types/domain';

interface CustomersViewProps {
  onOpenOrder: (orderId: string) => void;
  onToast: (msg: string) => void;
}

export function CustomersView({ onOpenOrder, onToast }: CustomersViewProps) {
  const { activeStationId } = useAuth();
  const { customers, washOrders } = useStationData();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Customer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        `${c.firstName} ${c.lastName || ''}`.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q),
    );
  }, [customers, search]);

  const selectedCustomer = customers.find((c) => c.id === selectedId) ?? null;
  const customerOrders = useMemo(
    () => (selectedId ? washOrders.filter((o) => o.customerId === selectedId) : []),
    [washOrders, selectedId],
  );

  const openCreate = () => {
    setEditing(null);
    setFirstName('');
    setLastName('');
    setPhone('+225 ');
    setEmail('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setFirstName(c.firstName);
    setLastName(c.lastName || '');
    setPhone(c.phone || '');
    setEmail(c.email || '');
    setNotes(c.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStationId || !firstName.trim()) return;
    setSaving(true);
    try {
      await saveCustomer(activeStationId, {
        id: editing?.id,
        firstName,
        lastName,
        phone,
        email,
        notes,
        visitCount: editing?.visitCount ?? 0,
      });
      onToast(editing ? 'Fiche client mise à jour.' : 'Nouveau client ajouté.');
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Clients
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {customers.length} fiche(s) enregistrée(s)
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nouveau client</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom ou téléphone…"
          className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
          {filtered.map((c) => {
            const active = selectedId === c.id;
            return (
              <div
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setSelectedId(c.id)}
                className={`p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                  active
                    ? 'bg-sky-500/10'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {c.firstName} {c.lastName || ''}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {c.phone || 'Sans téléphone'} · {c.visitCount} passage(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(c);
                  }}
                  className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline shrink-0 cursor-pointer"
                >
                  Modifier
                </button>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="p-8 text-sm text-slate-500 text-center">Aucun client trouvé.</p>
          )}
        </div>

        <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 h-fit">
          {selectedCustomer ? (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {selectedCustomer.firstName} {selectedCustomer.lastName || ''}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedCustomer.phone || '—'} {selectedCustomer.email ? `· ${selectedCustomer.email}` : ''}
                </p>
                {selectedCustomer.notes && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                    {selectedCustomer.notes}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 mb-2">
                  Historique des lavages ({customerOrders.length})
                </p>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {customerOrders.map((ord) => (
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
                  {customerOrders.length === 0 && (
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
      </div>

      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Modifier le client' : 'Nouveau client'}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Prénom"
              className="min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Nom"
              className="min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Téléphone (+225…)"
            className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (facultatif)"
            className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm"
          />
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Préférences / notes client…"
            className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#090D14] border border-slate-200 dark:border-slate-700 text-sm resize-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </form>
      </ModalSheet>
    </div>
  );
}
