import { useMemo, useState } from 'react';
import {
  ArrowRight, BadgeCheck, Check, Clock3, MapPin, Search, ShieldCheck, UsersRound, X,
} from 'lucide-react';
import BookingModal from '../components/BookingModal';
import { useServiceCatalog } from '../hooks/useServiceCatalog';

interface ServicesPageProps {
  onNavigate: (page: string) => void;
}

export default function ServicesPage({ onNavigate }: ServicesPageProps) {
  const { services } = useServiceCatalog();
  const [bookingService, setBookingService] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All services');
  const [search, setSearch] = useState('');
  const categories = useMemo(() => ['All services', ...new Set(services.map(service => service.category))], [services]);

  const filteredServices = useMemo(() => {
    const term = search.trim().toLowerCase();
    return services.filter(service => {
      const inCategory = selectedCategory === 'All services' || service.category === selectedCategory;
      const inSearch = !term || `${service.name} ${service.category} ${service.description} ${service.features.join(' ')}`.toLowerCase().includes(term);
      return inCategory && inSearch;
    });
  }, [search, selectedCategory]);

  return (
    <div className="min-h-screen bg-[#f7f9f6]">
      <section className="relative isolate overflow-hidden bg-[#0c3326] text-white">
        <div aria-hidden="true" className="absolute -right-24 -top-40 -z-10 h-[32rem] w-[32rem] rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute right-12 top-8 -z-10 h-64 w-64 rounded-full bg-primary-400/15 blur-3xl" />
        <div className="container mx-auto px-4 pb-16 pt-12 sm:pb-20 sm:pt-16 lg:px-6 lg:pb-24">
          <div className="grid items-end gap-10 lg:grid-cols-[1fr_auto]">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-100"><MapPin size={14} /> Home and business services · Northern Nigeria</div>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">The right help for<br className="hidden sm:block" /> <span className="text-emerald-300">what matters.</span></h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-emerald-50/80 sm:text-lg sm:leading-8">Find dependable local professionals for your home, your business, and the little things that keep life moving.</p>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-white/85">
                <span className="inline-flex items-center gap-2"><BadgeCheck size={17} className="text-emerald-300" /> Reviewed professionals</span>
                <span className="inline-flex items-center gap-2"><Clock3 size={17} className="text-emerald-300" /> Flexible hiring options</span>
                <span className="inline-flex items-center gap-2"><ShieldCheck size={17} className="text-emerald-300" /> Support from our team</span>
              </div>
            </div>
            <div className="hidden min-w-48 rounded-2xl border border-white/15 bg-white/[0.07] p-5 lg:block">
              <p className="text-4xl font-extrabold">{services.length.toString().padStart(2, '0')}</p><p className="mt-1 text-sm font-medium text-emerald-100/75">available services</p>
              <div className="mt-4 flex -space-x-2" aria-hidden="true">{['S', 'D', 'E', 'P'].map((letter, index) => <span key={letter} className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0c3326] text-xs font-bold text-white ${['bg-emerald-500', 'bg-amber-500', 'bg-sky-600', 'bg-violet-500'][index]}`}>{letter}</span>)}</div>
              <p className="mt-3 text-xs text-emerald-50/70">One local network, many ways to help.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 -mt-7 pb-8">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="flex flex-col gap-5 rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-[0_16px_48px_rgba(12,51,38,0.09)] sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm"><Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" /><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search cleaners, plumbing, tutoring…" aria-label="Search services" className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-3 pl-11 pr-10 text-sm text-neutral-900 outline-none transition focus:border-primary-400 focus:bg-white focus:ring-4 focus:ring-primary-100" />{search && <button onClick={() => setSearch('')} aria-label="Clear service search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-neutral-400 hover:bg-neutral-200"><X size={15} /></button>}</div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter services by category">{categories.map(category => <button key={category} type="button" onClick={() => setSelectedCategory(category)} aria-pressed={selectedCategory === category} className={`rounded-full px-4 py-2.5 text-xs font-bold transition sm:text-sm ${selectedCategory === category ? 'bg-primary-700 text-white shadow-sm' : 'bg-neutral-100 text-neutral-600 hover:bg-primary-50 hover:text-primary-800'}`}>{category}</button>)}</div>
          </div>
        </div>
      </section>

      <section className="pb-16 pt-5 sm:pb-20">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Find your fit</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">Services made simple</h2></div>
            <p className="text-sm text-neutral-500">Showing <span className="font-bold text-neutral-800">{filteredServices.length}</span> {filteredServices.length === 1 ? 'service' : 'services'}</p>
          </div>

          {filteredServices.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredServices.map((service, index) => {
              const Icon = service.icon;
              return <article key={service.id || service.name} className="group relative flex min-h-[25rem] flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_5px_24px_rgba(15,61,44,0.045)] transition duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-[0_20px_48px_rgba(15,61,44,0.12)] sm:p-6">
                <div aria-hidden="true" className="absolute -right-8 -top-9 h-32 w-32 rounded-full bg-primary-50 transition-transform duration-500 group-hover:scale-125" />
                <div className="relative flex items-start justify-between gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-700 text-white shadow-lg shadow-primary-900/15 transition duration-300 group-hover:rotate-[-4deg] group-hover:scale-105"><Icon size={26} strokeWidth={1.8} /></span>
                  <span className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-[11px] font-bold text-neutral-600">{service.category}</span>
                </div>
                <div className="relative mt-5"><h3 className="text-xl font-extrabold leading-snug tracking-tight text-neutral-900">{service.name}</h3><p className="mt-2 min-h-[3.5rem] text-sm leading-6 text-neutral-600">{service.description}</p></div>
                <div className="relative mt-5 border-t border-neutral-100 pt-4"><p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400">Popular requests</p><ul className="space-y-2.5">{service.features.map(feature => <li key={feature} className="flex items-start gap-2.5 text-sm text-neutral-700"><span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700"><Check size={11} strokeWidth={3} /></span>{feature}</li>)}</ul></div>
                <div className="relative mt-auto flex items-center gap-3 pt-6"><button onClick={() => setBookingService(service.name)} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-800 focus-visible:outline-offset-2">Book this service <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" /></button><span aria-label={`Service ${index + 1} of ${services.length}`} className="text-xs font-semibold tabular-nums text-neutral-400">{String(index + 1).padStart(2, '0')}</span></div>
              </article>;
            })}
          </div> : <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-700"><Search size={22} /></span><h3 className="mt-4 text-lg font-bold text-neutral-900">No matching services</h3><p className="mt-1 text-sm text-neutral-500">Try another search or choose a different category.</p><button onClick={() => { setSearch(''); setSelectedCategory('All services'); }} className="mt-5 rounded-lg px-4 py-2 text-sm font-bold text-primary-700 hover:bg-primary-50">Clear filters</button></div>}
        </div>
      </section>

      <section className="border-y border-neutral-200/70 bg-white py-16 sm:py-20">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center"><p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Flexible by design</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight text-neutral-900">Choose how you hire</h2><p className="mt-3 text-sm leading-6 text-neutral-600 sm:text-base">Book help for a one-off task or find the right person for ongoing work.</p></div>
          <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-2">
            {[{ title: 'Contract service', tag: 'For a job or project', text: 'Get help when you need it, with a clear start and finish.', features: ['Flexible duration', 'Great for repairs and one-off tasks', 'Talk through the details before work starts'], icon: Clock3 }, { title: 'Ongoing or permanent', tag: 'For regular support', text: 'Build a dependable routine with support that fits your home or team.', features: ['Consistent, ongoing help', 'Useful for homes and businesses', 'Discuss the right arrangement with our team'], icon: UsersRound }].map(option => {
              const Icon = option.icon;
              return <article key={option.title} className="rounded-2xl border border-neutral-200 bg-[#fbfcfa] p-6 sm:p-7"><div className="flex items-start gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"><Icon size={22} /></span><div><p className="text-xs font-bold uppercase tracking-wide text-primary-700">{option.tag}</p><h3 className="mt-1 text-xl font-extrabold text-neutral-900">{option.title}</h3><p className="mt-2 text-sm leading-6 text-neutral-600">{option.text}</p></div></div><ul className="mt-5 space-y-2.5">{option.features.map(feature => <li key={feature} className="flex gap-2.5 text-sm text-neutral-700"><Check size={17} className="mt-0.5 shrink-0 text-primary-700" />{feature}</li>)}</ul></article>;
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#f7f9f6] py-16 sm:py-20">
        <div className="container mx-auto px-4 lg:px-6"><div className="relative mx-auto flex max-w-5xl flex-col items-start gap-6 overflow-hidden rounded-[1.75rem] bg-primary-900 px-6 py-9 text-white shadow-xl shadow-primary-900/10 sm:px-10 sm:py-11 md:flex-row md:items-center md:justify-between"><div aria-hidden="true" className="absolute -right-12 -top-28 h-72 w-72 rounded-full border border-white/10" /><div className="relative max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">A good next step</p><h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Tell us what you need.</h2><p className="mt-2 text-sm leading-6 text-white/70 sm:text-base">We’ll help you find a service and arrangement that works for you.</p></div><div className="relative flex w-full flex-col gap-3 sm:w-auto sm:flex-row"><button onClick={() => setBookingService('Professional Cleaner')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-primary-900 transition hover:bg-emerald-50">Start a booking <ArrowRight size={16} /></button><button onClick={() => onNavigate('contact')} className="rounded-xl border border-white/25 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">Talk to our team</button></div></div></div>
      </section>

      {bookingService && <BookingModal serviceTitle={bookingService} onClose={() => setBookingService(null)} />}
    </div>
  );
}
