import { useEffect, useState } from 'react';
import {
  Car, ChefHat, GraduationCap, Hammer, Settings, Sparkles, Wrench, Zap,
  type LucideIcon,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

export interface ServiceCatalogItem {
  id?: string;
  name: string;
  category: string;
  description: string;
  features: string[];
  sort_order: number;
  icon: LucideIcon;
}

const serviceIcon = (name: string, category: string): LucideIcon => {
  const value = `${name} ${category}`.toLowerCase();
  if (/driver|driv|transport/.test(value)) return Car;
  if (/electric|solar|wiring/.test(value)) return Zap;
  if (/plumb|pipe|water/.test(value)) return Wrench;
  if (/carpent|wood/.test(value)) return Hammer;
  if (/repair|technician|appliance|maintenance/.test(value)) return Settings;
  if (/cook|chef|food/.test(value)) return ChefHat;
  if (/tutor|instructor|learn|teach/.test(value)) return GraduationCap;
  return Sparkles;
};

export const fallbackServices: ServiceCatalogItem[] = [
  { name: 'Professional Cleaner', category: 'Home care', description: 'A calmer, fresher home with reliable help for everyday and deep cleaning.', features: ['Home and office cleaning', 'Deep and move-in cleans', 'Regular scheduled visits'], sort_order: 1, icon: Sparkles },
  { name: 'Professional Driver', category: 'Transport', description: 'Dependable drivers for daily travel, business trips, and airport runs.', features: ['Personal and business trips', 'Airport transfers', 'Long-distance journeys'], sort_order: 2, icon: Car },
  { name: 'Licensed Electrician', category: 'Skilled trades', description: 'Careful electrical installation, troubleshooting, and repair for your space.', features: ['Wiring and installations', 'Fault finding and repair', 'Generator and solar setup'], sort_order: 3, icon: Zap },
  { name: 'Expert Plumber', category: 'Skilled trades', description: 'Get leaks, drainage, and water systems sorted by an experienced plumber.', features: ['Pipe repair and installation', 'Leak and drainage fixes', 'Kitchen and bathroom plumbing'], sort_order: 4, icon: Wrench },
  { name: 'Carpenter & Woodwork', category: 'Skilled trades', description: 'Made-to-fit furniture and reliable woodwork for homes and businesses.', features: ['Custom furniture', 'Cabinet and door fitting', 'Furniture and wood repairs'], sort_order: 5, icon: Hammer },
  { name: 'Repair Technician', category: 'Skilled trades', description: 'Practical support for appliances, electronics, AC, and everyday repairs.', features: ['Appliance servicing', 'AC and electronics repair', 'General maintenance'], sort_order: 6, icon: Settings },
  { name: 'Cook & Personal Chef', category: 'Home care', description: 'Good food for everyday routines, special occasions, and busy teams.', features: ['Daily meal preparation', 'Event and office catering', 'Meal planning and dietary needs'], sort_order: 7, icon: ChefHat },
  { name: 'Tutor & Instructor', category: 'Learning', description: 'Patient, qualified tutors for school subjects, exam prep, and new skills.', features: ['Primary and secondary subjects', 'Exam preparation', 'Languages and professional skills'], sort_order: 8, icon: GraduationCap },
];

export function useServiceCatalog() {
  const [services, setServices] = useState<ServiceCatalogItem[]>(fallbackServices);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data, error } = await supabase
        .from('service_catalog')
        .select('id,name,category,description,features,sort_order')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });
      if (cancelled) return;
      if (error || !data) {
        setLoading(false);
        return;
      }
      setServices(data.map(row => ({
        id: row.id,
        name: row.name,
        category: row.category,
        description: row.description || '',
        features: Array.isArray(row.features) ? row.features : [],
        sort_order: row.sort_order,
        icon: serviceIcon(row.name, row.category),
      })));
      setLoading(false);
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  return { services, loading };
}
