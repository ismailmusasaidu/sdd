import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Briefcase, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ProfessionalSlide {
  id: string;
  title: string;
  subtitle: string;
  service_category: string;
  image_url: string;
  cta_label: string;
  cta_service: string;
}

const starterSlides: ProfessionalSlide[] = [
  { id: 'cleaning', title: 'A fresh start, beautifully done.', subtitle: 'Thoughtful home and office cleaning from people you can trust.', service_category: 'Home cleaning', image_url: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=2000&q=90', cta_label: 'Book cleaning', cta_service: 'Cleaner' },
  { id: 'driver', title: 'Your day, moving smoothly.', subtitle: 'Dependable drivers for everyday travel and business journeys.', service_category: 'Driving', image_url: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=2000&q=90', cta_label: 'Find a driver', cta_service: 'Driver' },
  { id: 'electrician', title: 'Good work you can feel confident about.', subtitle: 'Local electricians for installations, repairs, and safer spaces.', service_category: 'Electrical', image_url: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=2000&q=90', cta_label: 'Book an electrician', cta_service: 'Electrician' },
  { id: 'plumber', title: 'Reliable help, right when you need it.', subtitle: 'Get leaks, plumbing, and drainage issues taken care of.', service_category: 'Plumbing', image_url: 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=2000&q=90', cta_label: 'Book a plumber', cta_service: 'Plumber' },
  { id: 'carpentry', title: 'Thoughtful details, made to fit.', subtitle: 'Skilled local carpenters for furniture and practical woodwork.', service_category: 'Carpentry', image_url: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=2000&q=90', cta_label: 'Find a carpenter', cta_service: 'Carpenter' },
  { id: 'repairs', title: 'Small fixes. Big peace of mind.', subtitle: 'Practical support for appliances, AC, and everyday repairs.', service_category: 'Repairs & maintenance', image_url: 'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=2000&q=90', cta_label: 'Find a technician', cta_service: 'Repair Technician' },
  { id: 'chef', title: 'More care in every meal.', subtitle: 'Make everyday cooking and special occasions feel easier.', service_category: 'Cooking', image_url: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=2000&q=90', cta_label: 'Find a cook', cta_service: 'Cook / Chef' },
  { id: 'tutor', title: 'Room to learn and grow.', subtitle: 'Patient tutors for school subjects, exam prep, and new skills.', service_category: 'Tutoring', image_url: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=2000&q=90', cta_label: 'Find a tutor', cta_service: 'Tutor' },
];

interface ProfessionalSliderProps {
  onBook: (service: string) => void;
  onJoin: () => void;
}

export default function ProfessionalSlider({ onBook, onJoin }: ProfessionalSliderProps) {
  const [slides, setSlides] = useState<ProfessionalSlide[]>(starterSlides);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    let mounted = true;
    const loadSlides = async () => {
      const { data, error } = await supabase
        .from('homepage_slides')
        .select('id, title, subtitle, service_category, image_url, cta_label, cta_service')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (!mounted || error || !data?.length) return;
      setSlides(data as ProfessionalSlide[]);
      setCurrent(0);
    };
    void loadSlides();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setCurrent(index => (index + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const slide = slides[current] || slides[0];
  const move = (direction: number) => setCurrent(index => (index + direction + slides.length) % slides.length);

  return (
    <div style={{ minHeight: 'clamp(760px, calc(100svh - 4.5rem), 920px)' }} className="relative isolate flex items-stretch overflow-hidden">
      <img key={slide.id} src={slide.image_url} alt={slide.service_category} className="absolute inset-0 -z-20 h-full w-full object-cover animate-[slideFadeIn_500ms_ease-out]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071e17]/95 via-[#071e17]/72 to-[#071e17]/30" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071e17]/85 via-[#071e17]/10 to-[#071e17]/30" />

      <div className="container mx-auto flex w-full flex-col justify-center px-4 pb-32 pt-16 sm:px-6 sm:pb-36 sm:pt-20 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#0b3024]/55 px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-lg backdrop-blur-md">
            <MapPin size={14} className="text-emerald-300" /> Proudly serving Northern Nigeria
          </div>
          <h1 className="mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight text-white drop-shadow sm:text-6xl lg:text-7xl">
            Find good help.<br /><span className="text-emerald-300">Feel at home.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-white/85 drop-shadow sm:text-lg sm:leading-8">
            Reliable people for the jobs that matter. Find skilled home and business professionals, all in one local service network.
          </p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row">
            <button onClick={() => onBook(slide.cta_service)} className="group inline-flex items-center justify-center gap-3 rounded-xl bg-primary-600 px-6 py-4 text-sm font-extrabold text-white shadow-xl shadow-black/20 transition hover:-translate-y-0.5 hover:bg-primary-700 focus-visible:outline-offset-4">
              {slide.cta_label} <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </button>
            <button onClick={onJoin} className="inline-flex items-center justify-center rounded-xl border border-white/35 bg-white/10 px-6 py-4 text-sm font-bold text-white shadow-sm backdrop-blur transition hover:bg-white/20">
              Join as a professional
            </button>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-white/85">
            <span className="inline-flex items-center gap-2"><BadgeCheck size={17} className="text-emerald-300" /> Carefully reviewed applicants</span>
            <span className="inline-flex items-center gap-2"><Briefcase size={16} className="text-emerald-300" /> Home and business bookings</span>
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 border-t border-white/15 bg-gradient-to-t from-[#061b14]/90 to-[#061b14]/45 backdrop-blur-sm">
        <div className="container mx-auto flex items-end justify-between gap-4 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300 sm:text-xs">In the spotlight</p>
            <p className="mt-1 truncate text-lg font-extrabold text-white sm:text-2xl">{slide.title}</p>
            <p className="mt-1 hidden max-w-xl text-sm text-white/70 sm:block">{slide.subtitle}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <span className="hidden text-xs font-bold uppercase tracking-wide text-white/60 md:inline">{slide.service_category}</span>
            <div className="flex items-center gap-2" aria-label="Choose featured service">
              {slides.map((item, index) => <button key={item.id} type="button" onClick={() => setCurrent(index)} aria-label={`Show ${item.service_category} slide`} aria-current={index === current} className={`h-2 rounded-full transition-all ${index === current ? 'w-8 bg-emerald-300' : 'w-2 bg-white/45 hover:bg-white/80'}`} />)}
            </div>
            <div className="flex gap-1.5 sm:gap-2">
              <button type="button" onClick={() => move(-1)} aria-label="Previous slide" className="rounded-full border border-white/30 bg-white/10 p-2.5 text-white transition hover:bg-white/25 sm:p-3"><ArrowLeft size={16} /></button>
              <button type="button" onClick={() => move(1)} aria-label="Next slide" className="rounded-full border border-white/30 bg-white/10 p-2.5 text-white transition hover:bg-white/25 sm:p-3"><ArrowRight size={16} /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
