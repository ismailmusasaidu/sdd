import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export interface ServiceAreaContent {
  heading: string;
  description: string;
  locations: string[];
}

export const defaultServiceAreaContent: ServiceAreaContent = {
  heading: 'Serving Northern Nigeria',
  description: "We're proud to serve communities across Northern Nigeria, connecting local talent with opportunities and providing reliable services to households and businesses.",
  locations: ['Kano', 'Kaduna', 'Zaria', 'Katsina', 'Sokoto', 'Maiduguri'],
};

export function useServiceAreaContent() {
  const [content, setContent] = useState(defaultServiceAreaContent);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data, error } = await supabase
        .from('homepage_sections')
        .select('heading,description,locations')
        .eq('section_key', 'service_area')
        .maybeSingle();
      if (cancelled || error || !data) return;
      setContent({
        heading: data.heading,
        description: data.description || '',
        locations: Array.isArray(data.locations) ? data.locations : [],
      });
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  return content;
}
