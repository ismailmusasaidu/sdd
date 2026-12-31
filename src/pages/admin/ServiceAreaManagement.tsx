import { useEffect, useState } from 'react';
import { Loader2, MapPin, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { defaultServiceAreaContent } from '../../hooks/useServiceAreaContent';

export default function ServiceAreaManagement() {
  const [heading, setHeading] = useState(defaultServiceAreaContent.heading);
  const [description, setDescription] = useState(defaultServiceAreaContent.description);
  const [locations, setLocations] = useState(defaultServiceAreaContent.locations.join('\n'));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data, error: loadError } = await supabase
        .from('homepage_sections')
        .select('heading,description,locations')
        .eq('section_key', 'service_area')
        .maybeSingle();
      if (cancelled) return;
      if (loadError) setError(`Could not load this homepage section: ${loadError.message}`);
      else if (data) {
        setHeading(data.heading);
        setDescription(data.description || '');
        setLocations(Array.isArray(data.locations) ? data.locations.join('\n') : '');
      }
      setLoading(false);
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const locationList = [...new Set(locations.split('\n').map(item => item.trim()).filter(Boolean))];
    const { error: saveError } = await supabase.from('homepage_sections').upsert({
      section_key: 'service_area',
      heading: heading.trim(),
      description: description.trim(),
      locations: locationList,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'section_key' });
    if (saveError) setError(`Could not save this homepage section: ${saveError.message}`);
    else {
      setLocations(locationList.join('\n'));
      setNotice('Service area section updated on the homepage.');
    }
    setSaving(false);
  };

  return <div className="mx-auto max-w-5xl space-y-6">
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Homepage content</p>
      <h2 className="mt-1 text-3xl font-extrabold text-gray-900">Serving Northern Nigeria</h2>
      <p className="mt-2 max-w-2xl text-sm text-gray-600">Edit the heading, supporting text, and locations shown in the service area section at the bottom of the homepage.</p>
    </div>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    {notice && <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{notice}</div>}

    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.8fr)]">
      <form onSubmit={save} className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
        <label className="block text-sm font-semibold text-gray-700">Section heading<input required maxLength={100} disabled={loading} value={heading} onChange={event => setHeading(event.target.value)} className="mt-1.5 w-full rounded-xl border border-gray-300 px-3.5 py-3 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100 disabled:bg-gray-50" /></label>
        <label className="block text-sm font-semibold text-gray-700">Description<textarea maxLength={500} rows={5} disabled={loading} value={description} onChange={event => setDescription(event.target.value)} className="mt-1.5 w-full resize-y rounded-xl border border-gray-300 px-3.5 py-3 leading-6 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100 disabled:bg-gray-50" /></label>
        <label className="block text-sm font-semibold text-gray-700">Locations <span className="font-normal text-gray-400">(one per line)</span><textarea rows={7} disabled={loading} value={locations} onChange={event => setLocations(event.target.value)} placeholder={'Kano\nKaduna\nZaria'} className="mt-1.5 w-full resize-y rounded-xl border border-gray-300 px-3.5 py-3 leading-6 outline-none focus:border-primary-400 focus:ring-4 focus:ring-primary-100 disabled:bg-gray-50" /></label>
        <button type="submit" disabled={loading || saving} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 text-sm font-bold text-white shadow-sm transition hover:shadow-md disabled:cursor-wait disabled:opacity-70">{loading || saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}{loading ? 'Loading…' : saving ? 'Saving…' : 'Save homepage section'}</button>
      </form>

      <aside className="h-fit rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 to-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-primary-700"><MapPin size={15} /> Live preview</div>
        <h3 className="mt-4 text-2xl font-extrabold leading-tight text-neutral-900">{heading || 'Your section heading'}</h3>
        <p className="mt-3 text-sm leading-6 text-neutral-600">{description || 'Your description will appear here.'}</p>
        <div className="mt-5 flex flex-wrap gap-2">{locations.split('\n').map(item => item.trim()).filter(Boolean).map(location => <span key={location} className="rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 shadow-sm ring-1 ring-primary-100">{location}</span>)}{!locations.trim() && <span className="text-sm text-neutral-400">Add a location to preview it here.</span>}</div>
      </aside>
    </div>
  </div>;
}
