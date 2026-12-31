import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, Pencil, Plus, Save, Search, Trash2, UsersRound, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface TeamMember {
  id: string;
  name: string;
  position: string;
  bio: string;
  image_url: string;
  email: string;
  linkedin_url: string;
  sort_order: number;
  is_active: boolean;
}

type TeamForm = Omit<TeamMember, 'id' | 'sort_order' | 'is_active'>;
const emptyForm: TeamForm = { name: '', position: '', bio: '', image_url: '', email: '', linkedin_url: '' };

export default function TeamManagement() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [form, setForm] = useState<TeamForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadMembers = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from('team_members')
      .select('id,name,position,bio,image_url,email,linkedin_url,sort_order,is_active')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });
    if (loadError) setError(`Could not load team members: ${loadError.message}`);
    else setMembers((data || []) as TeamMember[]);
    setLoading(false);
  }, []);

  useEffect(() => { void loadMembers(); }, [loadMembers]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
  };

  const editMember = (member: TeamMember) => {
    setEditingId(member.id);
    setForm({
      name: member.name,
      position: member.position,
      bio: member.bio,
      image_url: member.image_url,
      email: member.email,
      linkedin_url: member.linkedin_url,
    });
    setError('');
    setNotice('');
  };

  const saveMember = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const values = {
      name: form.name.trim(),
      position: form.position.trim(),
      bio: form.bio.trim(),
      image_url: form.image_url.trim(),
      email: form.email.trim(),
      linkedin_url: form.linkedin_url.trim(),
      updated_at: new Date().toISOString(),
    };
    try {
      const query = editingId
        ? supabase.from('team_members').update(values).eq('id', editingId)
        : supabase.from('team_members').insert({ ...values, sort_order: members.length + 1 });
      const { error: saveError } = await query;
      if (saveError) throw saveError;
      setNotice(editingId ? 'Team member details updated.' : 'Team member added to the homepage.');
      resetForm();
      await loadMembers();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this team member.');
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (member: TeamMember) => {
    const action = member.is_active ? 'hide from the homepage' : 'show on the homepage';
    if (!window.confirm(`Do you want to ${action} “${member.name}”?`)) return;
    setBusyId(member.id);
    setError('');
    setNotice('');
    const { error: updateError } = await supabase
      .from('team_members')
      .update({ is_active: !member.is_active, updated_at: new Date().toISOString() })
      .eq('id', member.id);
    if (updateError) setError(updateError.message);
    else {
      setNotice(member.is_active ? 'Team member hidden from the homepage.' : 'Team member is visible on the homepage again.');
      await loadMembers();
    }
    setBusyId(null);
  };

  const deleteMember = async (member: TeamMember) => {
    if (!window.confirm(`Permanently delete “${member.name}” from the team list?`)) return;
    setBusyId(member.id);
    setError('');
    setNotice('');
    const { error: deleteError } = await supabase.from('team_members').delete().eq('id', member.id);
    if (deleteError) setError(deleteError.message);
    else {
      if (editingId === member.id) resetForm();
      setNotice('Team member permanently deleted.');
      await loadMembers();
    }
    setBusyId(null);
  };

  const filteredMembers = members.filter(member =>
    `${member.name} ${member.position}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Homepage profiles</p>
        <h2 className="mt-1 text-3xl font-extrabold text-gray-900">Manage team members</h2>
        <p className="mt-2 max-w-2xl text-sm text-gray-600">Update names, roles, photos, bios, and contact links. Hidden members won’t appear on the homepage.</p>
      </div>
      <div className="flex gap-2 text-xs font-bold">
        <span className="rounded-xl bg-white px-3 py-2 text-gray-600 ring-1 ring-gray-200">{members.length} total</span>
        <span className="rounded-xl bg-green-50 px-3 py-2 text-green-700 ring-1 ring-green-100">{members.filter(member => member.is_active).length} visible</span>
      </div>
    </div>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    {notice && <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{notice}</div>}

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
      <section className="min-w-0 space-y-4">
        <div className="relative"><Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search team members or roles" aria-label="Search team members" className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></div>
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          {loading ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-gray-500"><Loader2 size={17} className="animate-spin" /> Loading team…</div> : filteredMembers.length === 0 ? <div className="p-10 text-center"><UsersRound size={28} className="mx-auto text-primary-600" /><p className="mt-3 font-bold text-gray-900">{members.length ? 'No matching team members' : 'No team profiles yet'}</p><p className="mt-1 text-sm text-gray-500">{members.length ? 'Try another search.' : 'Add a team profile to show it on the homepage.'}</p></div> : <div className="divide-y divide-gray-100">{filteredMembers.map(member => <article key={member.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary-50 text-sm font-extrabold text-primary-700">{member.image_url ? <img src={member.image_url} alt="" className="h-full w-full object-cover" /> : member.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('')}</div>
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-gray-900">{member.name}</h3><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${member.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{member.is_active ? 'Visible' : 'Hidden'}</span></div><p className="mt-0.5 text-sm font-medium text-primary-700">{member.position}</p>{member.bio && <p className="mt-1 line-clamp-2 text-xs text-gray-500">{member.bio}</p>}</div>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
              <button type="button" onClick={() => editMember(member)} aria-label={`Edit ${member.name}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-bold text-gray-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-800"><Pencil size={14} /> Edit</button>
              <button type="button" onClick={() => void toggleVisibility(member)} disabled={busyId === member.id} aria-label={member.is_active ? `Hide ${member.name}` : `Show ${member.name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:opacity-50">{busyId === member.id ? <Loader2 size={15} className="animate-spin" /> : member.is_active ? <EyeOff size={15} /> : <Eye size={15} />}</button>
              <button type="button" onClick={() => void deleteMember(member)} disabled={busyId === member.id} aria-label={`Delete ${member.name}`} className="grid h-9 w-9 place-items-center rounded-lg border border-red-100 text-red-600 transition hover:bg-red-50 disabled:opacity-50"><Trash2 size={15} /></button>
            </div>
          </article>)}</div>}
        </div>
      </section>

      <form onSubmit={saveMember} className="h-fit space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-primary-700">Team profile</p><h3 className="mt-1 text-xl font-extrabold text-gray-900">{editingId ? 'Edit member' : 'Add a member'}</h3></div>{editingId && <button type="button" onClick={resetForm} aria-label="Cancel editing" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={17} /></button>}</div>
        <label className="block text-sm font-semibold text-gray-700">Full name<input required maxLength={100} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Team member name" className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
        <label className="block text-sm font-semibold text-gray-700">Job title<input required maxLength={100} value={form.position} onChange={event => setForm({ ...form, position: event.target.value })} placeholder="e.g. Operations Manager" className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
        <label className="block text-sm font-semibold text-gray-700">Short bio<textarea maxLength={240} rows={3} value={form.bio} onChange={event => setForm({ ...form, bio: event.target.value })} placeholder="A short introduction" className="mt-1.5 w-full resize-y rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
        <label className="block text-sm font-semibold text-gray-700">Photo URL<input type="url" value={form.image_url} onChange={event => setForm({ ...form, image_url: event.target.value })} placeholder="https://example.com/photo.jpg" className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-gray-700">Email<input type="email" maxLength={254} value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} placeholder="name@example.com" className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
          <label className="block text-sm font-semibold text-gray-700">LinkedIn URL<input type="url" value={form.linkedin_url} onChange={event => setForm({ ...form, linkedin_url: event.target.value })} placeholder="https://linkedin.com/in/…" className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100" /></label>
        </div>
        <button type="submit" disabled={saving} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 text-sm font-bold text-white shadow-sm transition hover:shadow-md disabled:cursor-wait disabled:opacity-70">{saving ? <Loader2 size={17} className="animate-spin" /> : editingId ? <Save size={17} /> : <Plus size={17} />}{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add team member'}</button>
      </form>
    </div>
  </div>;
}
