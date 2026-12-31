import type { LucideIcon } from 'lucide-react';

interface ServiceCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick?: () => void;
}

export default function ServiceCard({ icon: Icon, title, description, onClick }: ServiceCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl border border-neutral-200/80 bg-white p-5 text-left shadow-[0_5px_24px_rgba(15,61,44,0.045)] transition-all duration-300 hover:-translate-y-1 hover:border-primary-200 hover:shadow-[0_18px_42px_rgba(15,61,44,0.12)] focus-visible:outline-offset-4 sm:p-6"
    >
      <div aria-hidden="true" className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-primary-50/80 transition-transform duration-500 group-hover:scale-125" />
      <div className="relative mb-5 flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-700 text-white shadow-md shadow-primary-900/10 transition-transform duration-300 group-hover:rotate-[-4deg] group-hover:scale-105">
          <Icon size={22} strokeWidth={1.9} />
        </div>
        <span className="rounded-full bg-neutral-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-500">Danhausa</span>
      </div>
      <h3 className="relative mb-2 text-base font-extrabold tracking-tight text-neutral-900 transition-colors group-hover:text-primary-700 sm:text-lg">{title}</h3>
      <p className="relative min-h-[3rem] text-sm leading-6 text-neutral-600">{description}</p>
      <div className="relative mt-5 flex items-center justify-between border-t border-neutral-100 pt-4 font-bold text-primary-700">
        <span className="text-xs sm:text-sm">Explore service</span>
        <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-primary-700 group-hover:text-white">→</span>
      </div>
    </button>
  );
}
