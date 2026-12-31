import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Slide {
  id: string;
  title: string;
  subtitle: string;
  service_category: string;
  image_url: string;
  cta_label: string;
  cta_service: string;
  sort_order: number;
  is_active: boolean;
}

type SlideForm = Omit<Slide, 'id'>;
const emptyForm: SlideForm = { title: '', subtitle: '', service_category: 'Home cleaning', image_url: '', cta_label: 'Book this service', cta_service: 'Cleaner', sort_order: 0, is_active: true };
const categories = ['Home cleaning', 'Driving', 'Electrical', 'Plumbing', 'Carpentry', 'Repairs & maintenance', 'Cooking', 'Tutoring', 'Business services'];

export default function HomepageSliderManagement() {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [form, setForm] = useState<SlideForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadSlides = async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase.from('homepage_slides').select('*').order('sort_order', { ascending: true });
    if (loadError) setError(`Could not load slides: ${loadError.message}`);
    else setSlides((data || []) as Slide[]);
    setLoading(false);
  };

  useEffect(() => { void loadSlides(); }, []);
  useEffect(() => {
    if (!imageFile) { setPreviewUrl(''); return; }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const reset = () => { setForm({ ...emptyForm, sort_order: slides.length }); setImageFile(null); setEditingId(null); setError(''); };
  const beginEdit = (slide: Slide) => {
    const { id, ...values } = slide;
    setEditingId(id);
    setForm(values);
    setImageFile(null);
    setError('');
  };

  const uploadImage = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error('Choose a JPG, PNG, WEBP, or AVIF image smaller than 10 MB.');
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `slides/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from('homepage-slides').upload(path, file, { upsert: false });
    if (uploadError) throw uploadError;
    return supabase.storage.from('homepage-slides').getPublicUrl(path).data.publicUrl;
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const imageUrl = imageFile ? await uploadImage(imageFile) : form.image_url;
      if (!imageUrl) throw new Error('Upload an image for this slide.');
      const values = { ...form, image_url: imageUrl, sort_order: Number(form.sort_order) || 0 };
      const query = editingId
        ? supabase.from('homepage_slides').update(values).eq('id', editingId)
        : supabase.from('homepage_slides').insert(values);
      const { error: saveError } = await query;
      if (saveError) throw saveError;
      reset();
      await loadSlides();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this slide.');
    } finally {
      setSaving(false);
    }
  };

  const removeSlide = async (slide: Slide) => {
    if (!window.confirm(`Delete “${slide.title}” from the homepage slider?`)) return;
    setError('');
    const { error: deleteError } = await supabase.from('homepage_slides').delete().eq('id', slide.id);
    if (deleteError) setError(deleteError.message);
    else await loadSlides();
  };

  const changeOrder = async (slide: Slide, offset: number) => {
    const index = slides.findIndex(item => item.id === slide.id);
    const other = slides[index + offset];
    if (!other) return;
    const { error: orderError } = await supabase.from('homepage_slides').update({ sort_order: other.sort_order }).eq('id', slide.id);
    if (!orderError) await supabase.from('homepage_slides').update({ sort_order: slide.sort_order }).eq('id', other.id);
    if (orderError) setError(orderError.message);
    else await loadSlides();
  };

  const toggleActive = async (slide: Slide) => {
    const { error: updateError } = await supabase.from('homepage_slides').update({ is_active: !slide.is_active }).eq('id', slide.id);
    if (updateError) setError(updateError.message);
    else await loadSlides();
  };

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Homepage</p><h2 className="mt-1 text-3xl font-extrabold text-gray-900">Professional slider</h2><p className="mt-2 max-w-2xl text-sm text-gray-600">Show the services your team provides. Upload a photo, write the slide copy, and choose which slides appear in the hero.</p></div>
      <button onClick={() => { reset(); setEditingId(null); }} className="inline-flex items-center gap-2 rounded-xl bg-primary-700 px-4 py-3 text-sm font-bold text-white hover:bg-primary-800"><Plus size={17} /> Add slide</button>
    </div>

    {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.8fr)]">
      <div className="space-y-4">
        {loading ? <div className="rounded-2xl bg-white p-8 text-sm text-gray-500">Loading slides…</div> : slides.length === 0 ? <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center"><ImagePlus size={32} className="mx-auto text-primary-600" /><p className="mt-3 font-bold text-gray-900">No custom slides yet</p><p className="mt-1 text-sm text-gray-500">The homepage will show its built-in service photos until you add a slide.</p></div> : slides.map((slide, index) => <article key={slide.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm sm:flex">
          <img src={slide.image_url} alt={slide.service_category} className="h-48 w-full object-cover sm:h-auto sm:w-56" />
          <div className="flex min-w-0 flex-1 flex-col p-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-primary-700">{slide.service_category}</p><h3 className="mt-1 text-lg font-bold text-gray-900">{slide.title}</h3></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${slide.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>{slide.is_active ? 'Visible' : 'Hidden'}</span></div>
            <p className="mt-2 line-clamp-2 text-sm text-gray-600">{slide.subtitle}</p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
              <button onClick={() => void changeOrder(slide, -1)} disabled={index === 0} aria-label="Move slide up" className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40"><ArrowUp size={16} /></button>
              <button onClick={() => void changeOrder(slide, 1)} disabled={index === slides.length - 1} aria-label="Move slide down" className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40"><ArrowDown size={16} /></button>
              <button onClick={() => void toggleActive(slide)} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700">{slide.is_active ? 'Hide' : 'Show'}</button>
              <button onClick={() => beginEdit(slide)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700"><Pencil size={14} /> Edit</button>
              <button onClick={() => void removeSlide(slide)} aria-label={`Delete ${slide.title}`} className="rounded-lg border border-red-100 p-2 text-red-600"><Trash2 size={15} /></button>
            </div>
          </div>
        </article>)}
      </div>

      <form onSubmit={handleSave} className="h-fit space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between"><h3 className="text-lg font-bold text-gray-900">{editingId ? 'Edit slide' : 'New slide'}</h3>{editingId && <button type="button" onClick={reset} aria-label="Cancel edit" className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={17} /></button>}</div>
        <label className="block text-sm font-semibold text-gray-700">Main heading<input required maxLength={100} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5" placeholder="Skilled hands for every repair" /></label>
        <label className="block text-sm font-semibold text-gray-700">Supporting text<textarea required maxLength={240} rows={3} value={form.subtitle} onChange={event => setForm({ ...form, subtitle: event.target.value })} className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5" /></label>
        <label className="block text-sm font-semibold text-gray-700">Service category<select value={form.service_category} onChange={event => setForm({ ...form, service_category: event.target.value })} className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5">{categories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label className="block text-sm font-semibold text-gray-700">Slide image<input required={!form.image_url && !imageFile} type="file" accept="image/*" onChange={event => setImageFile(event.target.files?.[0] || null)} className="mt-1.5 block w-full text-sm font-normal text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-50 file:px-3 file:py-2 file:font-semibold file:text-primary-800" /><span className="mt-1 block text-xs font-normal text-gray-500">Use a clear, landscape photo that shows the service. Maximum 10 MB.</span></label>
        {(previewUrl || form.image_url) && <img src={previewUrl || form.image_url} alt="Slide preview" className="h-36 w-full rounded-xl object-cover" />}
        <div className="grid grid-cols-2 gap-3"><label className="block text-sm font-semibold text-gray-700">Button label<input value={form.cta_label} onChange={event => setForm({ ...form, cta_label: event.target.value })} className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5" /></label><label className="block text-sm font-semibold text-gray-700">Booking service<input value={form.cta_service} onChange={event => setForm({ ...form, cta_service: event.target.value })} className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5" /></label></div>
        <div className="grid grid-cols-2 gap-3"><label className="block text-sm font-semibold text-gray-700">Position<input type="number" min="0" value={form.sort_order} onChange={event => setForm({ ...form, sort_order: Number(event.target.value) })} className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5" /></label><label className="flex items-center gap-2 pt-6 text-sm font-semibold text-gray-700"><input type="checkbox" checked={form.is_active} onChange={event => setForm({ ...form, is_active: event.target.checked })} /> Show on homepage</label></div>
        <button disabled={saving} className="w-full rounded-xl bg-primary-700 px-4 py-3 text-sm font-bold text-white hover:bg-primary-800 disabled:opacity-60">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add to homepage'}</button>
      </form>
    </div>
  </div>;
}
