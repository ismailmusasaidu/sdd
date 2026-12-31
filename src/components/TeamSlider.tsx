import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Linkedin, Mail, UsersRound } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface TeamMember {
  id?: string;
  name: string;
  position: string;
  image_url: string;
  bio: string;
  email: string;
  linkedin_url: string;
  sort_order: number;
}

const fallbackTeam: TeamMember[] = [
  { name: 'Ahmad Hassan', position: 'Founder & CEO', image_url: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=400', bio: 'Visionary leader with 15+ years in service industry', email: '', linkedin_url: '', sort_order: 1 },
  { name: 'Fatima Adeyemi', position: 'Chief Operations Officer', image_url: 'https://images.pexels.com/photos/1181690/pexels-photo-1181690.jpeg?auto=compress&cs=tinysrgb&w=400', bio: 'Expert in operational excellence and team management', email: '', linkedin_url: '', sort_order: 2 },
  { name: 'Musa Ibrahim', position: 'Head of Technology', image_url: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=400', bio: 'Tech innovator building scalable solutions', email: '', linkedin_url: '', sort_order: 3 },
  { name: 'Zainab Muhammad', position: 'Head of Quality Assurance', image_url: 'https://images.pexels.com/photos/1181472/pexels-photo-1181472.jpeg?auto=compress&cs=tinysrgb&w=400', bio: 'Ensuring highest standards in service delivery', email: '', linkedin_url: '', sort_order: 4 },
  { name: 'Ibrahim Yusuf', position: 'Community Manager', image_url: 'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=400', bio: 'Building and nurturing our vibrant community', email: '', linkedin_url: '', sort_order: 5 },
  { name: 'Aisha Kano', position: 'Marketing Director', image_url: 'https://images.pexels.com/photos/1381690/pexels-photo-1381690.jpeg?auto=compress&cs=tinysrgb&w=400', bio: 'Connecting us with customers across the region', email: '', linkedin_url: '', sort_order: 6 },
];

export default function TeamSlider() {
  const [members, setMembers] = useState<TeamMember[]>(fallbackTeam);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const loadTeam = async () => {
      const { data, error } = await supabase
        .from('team_members')
        .select('id,name,position,bio,image_url,email,linkedin_url,sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });
      if (!cancelled && !error && data) setMembers(data as TeamMember[]);
    };
    void loadTeam();
    return () => { cancelled = true; };
  }, []);

  if (members.length === 0) return null;

  const scrollRail = (direction: -1 | 1) => {
    railRef.current?.scrollBy({ left: direction * 330, behavior: 'smooth' });
  };

  return <section className="bg-neutral-50 py-16 sm:py-20">
    <div className="container mx-auto px-4">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
        <div className="max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary-700">People behind the platform</p>
          <h2 className="text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">Meet our team</h2>
          <p className="mt-3 text-base leading-7 text-neutral-600">Dedicated people connecting Northern Nigeria with quality services.</p>
        </div>
        {members.length > 1 && <div className="flex gap-2">
          <button type="button" onClick={() => scrollRail(-1)} aria-label="Scroll team members left" className="grid h-11 w-11 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-800"><ArrowLeft size={18} /></button>
          <button type="button" onClick={() => scrollRail(1)} aria-label="Scroll team members right" className="grid h-11 w-11 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-800"><ArrowRight size={18} /></button>
        </div>}
      </div>
      <div ref={railRef} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:thin] sm:gap-5">
        {members.map((member, index) => {
          const safeLinkedin = /^https?:\/\//i.test(member.linkedin_url) ? member.linkedin_url : '';
          return <article key={member.id || `${member.name}-${index}`} className="flex w-[min(84vw,19rem)] shrink-0 snap-start flex-col rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_5px_24px_rgba(15,61,44,0.045)] sm:w-[19rem] sm:p-6">
            <div className="flex items-center gap-4">
              <div className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-primary-50 text-lg font-extrabold text-primary-700 ring-1 ring-primary-100">
                <span>{member.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()}</span>
                {member.image_url && <img src={member.image_url} alt={member.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.style.display = 'none'; }} />}
              </div>
              <div className="min-w-0"><h3 className="text-lg font-extrabold leading-tight text-neutral-900">{member.name}</h3><p className="mt-1 text-sm font-semibold text-primary-700">{member.position}</p></div>
            </div>
            <p className="mt-5 min-h-16 flex-1 text-sm leading-6 text-neutral-600">{member.bio}</p>
            {(safeLinkedin || member.email) && <div className="mt-5 flex gap-2 border-t border-neutral-100 pt-4">
              {safeLinkedin && <a href={safeLinkedin} target="_blank" rel="noreferrer" aria-label={`${member.name} on LinkedIn`} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-primary-50 px-3 text-xs font-bold text-primary-800 transition hover:bg-primary-100"><Linkedin size={15} /> LinkedIn</a>}
              {member.email && <a href={`mailto:${member.email}`} aria-label={`Email ${member.name}`} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-100 px-3 text-xs font-bold text-neutral-700 transition hover:bg-neutral-200"><Mail size={15} /> Email</a>}
            </div>}
            {!safeLinkedin && !member.email && <div className="mt-5 flex items-center gap-2 border-t border-neutral-100 pt-4 text-xs font-semibold text-neutral-400"><UsersRound size={15} /> Danhausa team</div>}
          </article>;
        })}
      </div>
    </div>
  </section>;
}
