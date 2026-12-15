import { useState, useEffect, useCallback } from 'react';
import { fetchAnnonces, AnnonceFilters } from '../services/annonces';
import type { Annonce } from '../types';

export function useAnnonces(filters: AnnonceFilters = {}) {
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAnnonces(filters);
      setAnnonces(data);
    } catch (e) {
      setError('Impossible de charger les annonces');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(filters)]);

  useEffect(() => { load(); }, [load]);

  return { annonces, loading, error, refresh: load };
}
