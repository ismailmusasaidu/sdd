import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, Pencil, Plus, Save, Search, Sparkles, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ServiceRecord {
  id: string;
  name: string;
  category: string;
  description: string;
  features: string[];
  sort_order: number;
  is_active: boolean;
}

type ServiceForm = Pick<ServiceRecord, 'name' | 'category' | 'description'> & { features: string };

const emptyForm: ServiceForm = { name: '', category: 'Home care', description: '', features: '' };

export default function ServiceManagement() {
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [form, setForm] = useState<ServiceForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadServices = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from('service_catalog')
      .select('id,name,category,description,features,sort_order,is_active')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });
    if (loadError) setError(`Could not load the service list: ${loadError.message}`);
    else setServices((data || []) as ServiceRecord[]);
    setLoading(false);
  }, []);

  useEffect(() => { void loadServices(); }, [loadServices]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
  };

  const startEdit = (service: ServiceRecord) => {
    setEditingId(service.id);
    setForm({
      name: service.name,
      category: service.category,
      description: service.description,
      features: service.features.join('\n'),
    });
    setNotice('');
    setError('');
  };

  const saveService = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const values = {
      name: form.name.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      features: form.features.split('\n').map(feature => feature.trim()).filter(Boolean),
      updated_at: new Date().toISOString(),
    };
    try {
      const query = editingId
        ? supabase.from('service_catalog').update(values).eq('id', editingId)
        : supabase.from('service_catalog').insert({ ...values, sort_order: services.length + 1 });
      const { error: saveError } = await query;
      if (saveError) throw saveError;
      setNotice(editingId ? 'Service details updated.' : 'Service added to your catalog.');
      resetForm();
      await loadServices();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save this service.';
      setError(message.includes('duplicate key') ? 'A service with this name already exists.' : message);
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (service: ServiceRecord) => {
    const action = service.is_active ? 'remove from the public services list' : 'make available on the public services list';
    if (!window.confirm(`Do you want to ${action} “${service.name}”?`)) return;
    setBusyId(service.id);
    setError('');
    setNotice('');
    const { error: updateError } = await supabase
      .from('service_catalog')
      .update({ is_active: !service.is_active, updated_at: new Date().toISOString() })
      .eq('id', service.id);
    if (updateError) setError(updateError.message);
    else {
      setNotice(service.is_active ? 'Service removed from the public list. Past bookings are kept.' : 'Service is available on the public list again.');
      await loadServices();
    }
    setBusyId(null);
  };

  const deleteService = async (service: ServiceRecord) => {
    if (!window.confirm(`Permanently delete “${service.name}” from the service catalog? Existing bookings will keep their saved service name.`)) return;
    setBusyId(service.id);
    setError('');
    setNotice('');
    const { error: deleteError } = await supabase.from('service_catalog').delete().eq('id', service.id);
    if (deleteError) setError(deleteError.message);
    else {
      if (editingId === service.id) resetForm();
      setNotice('Service permanently deleted. Existing bookings are kept.');
      await loadServices();
    }
    setBusyId(null);
  };

  const filteredServices = services.filter(service =>
    `${service.name} ${service.category}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Public catalog</p>
        <h2 className="mt-1 text-3xl font-extrabold text-gray-900">Manage services</h2>
        <p className="mt-2 max-w-2xl text-sm text-gray-600">Add services, update their descriptions, or remove them from public booking. Past bookings stay in your records.</p>
      </div>
      <div className="flex gap-2 text-xs font-bold">
        <span className="rounded-xl bg-white px-3 py-2 text-gray-600 ring-1 ring-gray-200">{services.length} total</span>
        <span className="rounded-xl bg-green-50 px-3 py-2 text-green-700 ring-1 ring-green-100">{services.filter(service => service.is_active).length} listed</span>
      </div>
    </div>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    {notice && <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{notice}</div>}

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.75fr)]">
      <section className="min-w-0 space-y-4">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search services or categories" aria-label="Search services" className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" />
        </div>
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          {loading ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-gray-500"><Loader2 size={17} className="animate-spin" /> Loading services…</div> : filteredServices.length === 0 ? <div className="p-10 text-center"><Sparkles size={28} className="mx-auto text-primary-600" /><p className="mt-3 font-bold text-gray-900">{services.length ? 'No matching services' : 'Your catalog is empty'}</p><p className="mt-1 text-sm text-gray-500">{services.length ? 'Try a different search.' : 'Add a service with the form to get started.'}</p></div> : <div className="divide-y divide-gray-100">{filteredServices.map(service => <article key={service.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex min-w-0 items-start gap-3">
              <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${service.is_active ? 'bg-primary-50 text-primary-700' : 'bg-gray-100 text-gray-400'}`}><Sparkles size={18} /></span>
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-gray-900">{service.name}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${service.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{service.is_active ? 'Public' : 'Hidden'}</span></div><p className="mt-0.5 text-xs font-semibold text-primary-700">{service.category}</p>{service.description && <p className="mt-1 line-clamp-2 text-sm text-gray-500">{service.description}</p>}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
              <button type="button" onClick={() => startEdit(service)} aria-label={`Edit ${service.name}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-bold text-gray-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-800"><Pencil size={14} /> Edit</button>
              <button type="button" onClick={() => void toggleVisibility(service)} disabled={busyId === service.id} aria-label={service.is_active ? `Remove ${service.name} from public list` : `Restore ${service.name} to public list`} className="grid h-9 w-9 place-items-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:opacity-50">{busyId === service.id ? <Loader2 size={15} className="animate-spin" /> : service.is_active ? <EyeOff size={15} /> : <Eye size={15} />}</button>
              <button type="button" onClick={() => void deleteService(service)} disabled={busyId === service.id} aria-label={`Permanently delete ${service.name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-red-100 text-red-600 transition hover:bg-red-50 disabled:opacity-50"><Trash2 size={15} /></button>
            </div>
          </article>)}</div>}
        </div>
      </section>

      <form onSubmit={saveService} className="h-fit space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-primary-700">Catalog entry</p><h3 className="mt-1 text-xl font-extrabold text-gray-900">{editingId ? 'Edit service' : 'Add a service'}</h3></div>{editingId && <button type="button" onClick={resetForm} aria-label="Cancel editing" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={17} /></button>}</div>
        <label className="block text-sm font-semibold text-gray-700">Service name<input required maxLength={80} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="e.g. Appliance repair" className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
        <label className="block text-sm font-semibold text-gray-700">Category<input required maxLength={40} list="service-categories" value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} placeholder="e.g. Skilled trades" className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /><datalist id="service-categories"><option value="Home care" /><option value="Skilled trades" /><option value="Transport" /><option value="Learning" /><option value="Business support" /></datalist></label>
        <label className="block text-sm font-semibold text-gray-700">Short description<textarea maxLength={240} rows={3} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Describe what this service helps with" className="mt-1.5 w-full resize-y rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
        <label className="block text-sm font-semibold text-gray-700">Popular requests <span className="font-normal text-gray-400">(one per line)</span><textarea rows={4} value={form.features} onChange={event => setForm({ ...form, features: event.target.value })} placeholder={'Installations\nRepairs\nScheduled visits'} className="mt-1.5 w-full resize-y rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
        <button type="submit" disabled={saving} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 text-sm font-bold text-white shadow-sm transition hover:shadow-md disabled:cursor-wait disabled:opacity-70">{saving ? <Loader2 size={17} className="animate-spin" /> : editingId ? <Save size={17} /> : <Plus size={17} />}{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add service'}</button>
        <p className="text-xs leading-5 text-gray-500">Hidden services stop appearing in public pages and new service choices. Existing bookings remain unchanged.</p>
      </form>
    </div>
  </div>;
}
