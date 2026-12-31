import { useState } from 'react';
import { Smartphone, Star, Users, Shield, Clock, ArrowRight } from 'lucide-react';
import BookingModal from '../components/BookingModal';
import ServiceCard from '../components/ServiceCard';
import PartnersSlider from '../components/PartnersSlider';
import TeamSlider from '../components/TeamSlider';
import Gallery from '../components/Gallery';
import ProfessionalSlider from '../components/ProfessionalSlider';
import { useServiceCatalog } from '../hooks/useServiceCatalog';
import { useServiceAreaContent } from '../hooks/useServiceAreaContent';

interface HomePageProps {
  onNavigate: (page: string) => void;
}

export default function HomePage({ onNavigate }: HomePageProps) {
  const [bookingService, setBookingService] = useState<string | null>(null);
  const { services } = useServiceCatalog();
  const serviceAreaContent = useServiceAreaContent();

  const howItWorks = [
    {
      step: '1',
      title: 'Choose Service',
      description: 'Select from our range of professional services'
    },
    {
      step: '2',
      title: 'Select Duration',
      description: 'Choose contract or permanent arrangement'
    },
    {
      step: '3',
      title: 'Get Matched',
      description: 'We connect you with verified professionals'
    },
    {
      step: '4',
      title: 'Track & Review',
      description: 'Monitor progress and rate your experience'
    }
  ];

  const testimonials = [
    {
      name: 'Aisha Mohammed',
      role: 'Homeowner, Kano',
      content: 'Finding reliable help was always a challenge. Danhausa Services made it so easy! Our cleaner is professional and trustworthy.',
      rating: 5
    },
    {
      name: 'Ibrahim Yusuf',
      role: 'Business Owner, Kaduna',
      content: 'We hired multiple staff through Danhausa for our office. The verification process gives us peace of mind. Highly recommended!',
      rating: 5
    },
    {
      name: 'Fatima Abdullah',
      role: 'Parent, Zaria',
      content: 'The tutor we found through this platform has been amazing for our children. Professional service from start to finish.',
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen">
      <section className="relative isolate overflow-hidden bg-primary-950 text-white">
        <ProfessionalSlider onBook={setBookingService} onJoin={() => onNavigate('provider')} />
      </section>

      <section className="py-20 bg-white sm:py-24">
        <div className="container mx-auto px-4">
          <div className="mb-12 flex flex-col gap-4 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Thoughtful help, all in one place</p>
              <h2 className="text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">What can we help with?</h2>
              <p className="mt-3 text-base leading-7 text-neutral-600">
                From household help to business support, find the right professional for the work ahead.
              </p>
            </div>
            <button onClick={() => onNavigate('services')} className="inline-flex items-center gap-2 self-start rounded-lg px-1 py-2 text-sm font-bold text-primary-700 transition-colors hover:text-primary-900 sm:self-auto">
              See all services <ArrowRight size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {services.map(service => (
              <ServiceCard
                key={service.id || service.name}
                icon={service.icon}
                title={service.name}
                description={service.description}
                onClick={() => onNavigate('services')}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-[#f5f8f4] sm:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 sm:mb-16">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Simple from the start</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 mb-4">A smoother way to find help</h2>
            <p className="text-base leading-7 text-neutral-600 max-w-2xl mx-auto">
              Getting the help you need is simple and straightforward
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
            {howItWorks.map((item, index) => (
              <div key={index} className="text-left relative rounded-2xl border border-neutral-100 bg-white p-6 shadow-[0_5px_24px_rgba(15,61,44,0.045)] sm:p-7">
                {index < howItWorks.length - 1 && (
                  <div className="hidden lg:block absolute top-11 -right-3 z-10 h-px w-6 bg-primary-200"></div>
                )}
                <div className="bg-primary-50 text-primary-700 w-11 h-11 rounded-xl flex items-center justify-center text-sm font-extrabold mb-5 relative z-10">
                  {item.step}
                </div>
                <h3 className="text-lg font-bold text-neutral-900 mb-2">{item.title}</h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-white sm:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 sm:mb-16">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Care in every connection</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 mb-4">Help you can feel good about</h2>
            <p className="text-base text-neutral-600">A thoughtful experience for the people who need help and the people who provide it.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="bg-[#fbfcfa] rounded-2xl p-7 sm:p-8 shadow-[0_5px_24px_rgba(15,61,44,0.05)] hover:shadow-[0_16px_40px_rgba(15,61,44,0.1)] transition-all border border-neutral-100">
              <div className="bg-primary-50 w-14 h-14 rounded-2xl flex items-center justify-center mb-6">
                <Shield size={26} className="text-primary-700" />
              </div>
              <h3 className="text-2xl font-bold text-neutral-900 mb-3">Verified Workers</h3>
              <p className="text-neutral-600 leading-relaxed">
                All service providers are thoroughly verified and background-checked for your peace of mind
              </p>
            </div>
            <div className="bg-[#fbfcfa] rounded-2xl p-7 sm:p-8 shadow-[0_5px_24px_rgba(15,61,44,0.05)] hover:shadow-[0_16px_40px_rgba(15,61,44,0.1)] transition-all border border-neutral-100">
              <div className="bg-secondary-50 w-14 h-14 rounded-2xl flex items-center justify-center mb-6">
                <Clock size={26} className="text-secondary-600" />
              </div>
              <h3 className="text-2xl font-bold text-neutral-900 mb-3">Real-Time Tracking</h3>
              <p className="text-neutral-600 leading-relaxed">
                Track your service requests and stay updated every step of the way with live notifications
              </p>
            </div>
            <div className="bg-[#fbfcfa] rounded-2xl p-7 sm:p-8 shadow-[0_5px_24px_rgba(15,61,44,0.05)] hover:shadow-[0_16px_40px_rgba(15,61,44,0.1)] transition-all border border-neutral-100">
              <div className="bg-primary-50 w-14 h-14 rounded-2xl flex items-center justify-center mb-6">
                <Users size={26} className="text-primary-700" />
              </div>
              <h3 className="text-2xl font-bold text-neutral-900 mb-3">Trusted Community</h3>
              <p className="text-neutral-600 leading-relaxed">
                Join thousands of satisfied customers across Northern Nigeria and beyond
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-[#f5f8f4] sm:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 sm:mb-14">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Good people make a difference</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 mb-4">Stories from our community</h2>
            <p className="text-base text-neutral-600">Experiences shared by customers across the region.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="flex flex-col rounded-2xl border border-neutral-100 bg-white p-6 shadow-[0_5px_24px_rgba(15,61,44,0.045)] transition-all hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(15,61,44,0.1)] sm:p-7">
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex space-x-1" aria-label={`${testimonial.rating} out of 5 stars`}>
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} size={16} className="text-secondary-500 fill-current" />
                    ))}
                  </div>
                  <span aria-hidden="true" className="text-4xl leading-none text-primary-100">“</span>
                </div>
                <p className="flex-1 text-[15px] leading-7 text-neutral-700">{testimonial.content}</p>
                <div className="mt-6 flex items-center gap-3 border-t border-neutral-100 pt-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50 text-sm font-extrabold text-primary-700">{testimonial.name.split(' ').map(part => part[0]).slice(0, 2).join('')}</div>
                  <div>
                    <p className="text-sm font-bold text-neutral-900">{testimonial.name}</p>
                    <p className="mt-0.5 text-xs font-medium text-primary-700">{testimonial.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16 sm:py-20">
        <div className="container mx-auto px-4">
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-primary-900 px-6 py-12 text-white shadow-[0_25px_70px_rgba(9,42,30,0.18)] sm:px-12 sm:py-16">
            <div aria-hidden="true" className="absolute -right-16 -top-36 -z-10 h-96 w-96 rounded-full border border-white/10"></div>
            <div aria-hidden="true" className="absolute -right-4 -top-24 -z-10 h-72 w-72 rounded-full border border-white/10"></div>
            <div className="absolute bottom-0 right-0 -z-10 h-48 w-48 rounded-full bg-secondary-500/20 blur-3xl"></div>
            <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-secondary-300"><Smartphone size={23} /></div>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary-200">Your next step is simple</p>
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Let’s get the right help on the job.</h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-primary-100/80 sm:text-base">Tell us what you need, or connect with us as a skilled professional. We’ll help you take it from there.</p>
              </div>
              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
                <button onClick={() => setBookingService('Professional Cleaner')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-secondary-500 px-5 py-3.5 text-sm font-bold text-white transition-all hover:bg-secondary-400">
                  Book a service <ArrowRight size={16} />
                </button>
                <button onClick={() => onNavigate('provider')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-bold text-white transition-all hover:bg-white/10">
                  Become a provider <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <TeamSlider />

      <Gallery />

      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-neutral-900 mb-4">Trusted by Leading Organizations</h2>
            <p className="text-neutral-600 max-w-2xl mx-auto">
              Partnering with businesses, institutions, and organizations across Northern Nigeria
            </p>
          </div>
          <PartnersSlider />
        </div>
      </section>

      <section className="py-16 bg-neutral-50">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-neutral-900 mb-4">{serviceAreaContent.heading}</h2>
            <p className="text-neutral-600 mb-6 leading-relaxed">
              {serviceAreaContent.description}
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-neutral-700">
              {serviceAreaContent.locations.map(location => <span key={location} className="bg-neutral-100 px-4 py-2 rounded-full">{location}</span>)}
            </div>
          </div>
        </div>
      </section>

      {bookingService && (
        <BookingModal
          serviceTitle={bookingService}
          onClose={() => setBookingService(null)}
        />
      )}
    </div>
  );
}
