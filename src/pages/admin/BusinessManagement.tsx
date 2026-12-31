import { useEffect, useMemo, useState } from 'react';
import { Building2, Check, Search, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface BusinessProfile {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  location: string;
  industry: string;
  company_size: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export default function BusinessManagement() {
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | BusinessProfile['status']>('pending');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    void loadBusinesses();
  }, []);

  const loadBusinesses = async () => {
    setLoading(true);
    setError('');
    const { data, error: fetchError } = await supabase
      .from('business_profiles')
      .select('id, company_name, contact_name, email, phone, location, industry, company_size, status, created_at')
      .order('created_at', { ascending: false });
    if (fetchError) setError(fetchError.message);
    else setBusinesses(data || []);
    setLoading(false);
  };

  const updateStatus = async (business: BusinessProfile, status: BusinessProfile['status']) => {
    setUpdatingId(business.id);
    setError('');
    const { data, error: updateError } = await supabase
      .from('business_profiles')
      .update({ status })
      .eq('id', business.id)
      .select('id')
      .maybeSingle();
    if (updateError || !data) {
      setError(updateError?.message || 'The business status was not changed. Please refresh and try again.');
    } else {
      setBusinesses(prev => prev.map(item => item.id === business.id ? { ...item, status } : item));
    }
    setUpdatingId(null);
  };

  const visibleBusinesses = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return businesses.filter(item =>
      (filter === 'all' || item.status === filter) &&
      (!needle || [item.company_name, item.contact_name, item.email, item.phone, item.location]
        .some(value => value?.toLowerCase().includes(needle)))
    );
  }, [businesses, filter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Account approvals</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">Business accounts</h1>
          <p className="mt-1 text-sm text-gray-500">Review applications and manage business access.</p>
        </div>
        <div className="rounded-xl border border-primary-100 bg-white px-5 py-3 shadow-sm">
          <span className="text-2xl font-bold text-primary-800">{businesses.filter(item => item.status === 'pending').length}</span>
          <span className="ml-2 text-sm font-medium text-gray-500">pending review</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search business, contact, email, or location" className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm" />
        </div>
        <select value={filter} onChange={event => setFilter(event.target.value as typeof filter)} className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="all">All statuses</option>
        </select>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="py-16 text-center text-sm text-gray-500">Loading business accounts…</div>
        ) : visibleBusinesses.length === 0 ? (
          <div className="py-16 text-center">
            <Building2 size={32} className="mx-auto mb-3 text-gray-300" />
            <p className="font-semibold text-gray-700">No matching business accounts</p>
            <p className="mt-1 text-sm text-gray-500">Try another status or search term.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {visibleBusinesses.map(business => (
              <div key={business.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-gray-900">{business.company_name}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${business.status === 'approved' ? 'bg-green-100 text-green-800' : business.status === 'rejected' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{business.status}</span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600">{business.contact_name} · {business.industry || 'Industry not set'}</p>
                  <p className="mt-1 break-words text-xs text-gray-500">{business.email} · {business.phone} · {business.location}</p>
                  <p className="mt-1 text-xs text-gray-400">Applied {new Date(business.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {business.status !== 'approved' && <button disabled={updatingId === business.id} onClick={() => updateStatus(business, 'approved')} className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"><Check size={15} /> Approve</button>}
                  {business.status !== 'rejected' && <button disabled={updatingId === business.id} onClick={() => updateStatus(business, 'rejected')} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"><X size={15} /> Reject</button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
