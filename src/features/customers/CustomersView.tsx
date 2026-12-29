import { Plus, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStationData } from '../../context/StationDataContext';
import { saveCustomer } from '../../services/crmRepository';
import type { Customer } from '../../types/domain';
import { CustomerDetailPanel } from './CustomerDetailPanel';
import { CustomerEditorModal } from './CustomerEditorModal';
import { CustomersList } from './CustomersList';

interface CustomersViewProps {
  onOpenOrder: (orderId: string) => void;
  onToast: (msg: string) => void;
}

/**
 * Clients : recherche, liste filtrable, détail avec historique des
 * lavages et édition de fiche. La présentation est déléguée à
 * CustomersList, CustomerDetailPanel et CustomerEditorModal (Phase 8).
 */
export function CustomersView({ onOpenOrder, onToast }: CustomersViewProps) {
  const { activeStationId, role } = useAuth();
  const { customers, washOrders, vehicleCategories } = useStationData();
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
        <CustomersList
          customers={filtered}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onEdit={openEdit}
        />

        <CustomerDetailPanel
          customer={selectedCustomer}
          orders={customerOrders}
          onOpenOrder={onOpenOrder}
          stationId={activeStationId}
          vehicleCategories={vehicleCategories}
          canManageVehicles={role !== 'WASHER'}
          onToast={onToast}
        />
      </div>

      <CustomerEditorModal
        open={modalOpen}
        editing={editing !== null}
        firstName={firstName}
        onFirstNameChange={setFirstName}
        lastName={lastName}
        onLastNameChange={setLastName}
        phone={phone}
        onPhoneChange={setPhone}
        email={email}
        onEmailChange={setEmail}
        notes={notes}
        onNotesChange={setNotes}
        saving={saving}
        onClose={() => setModalOpen(false)}
        onSubmit={(e) => void handleSave(e)}
      />
    </div>
  );
}
