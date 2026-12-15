import { useState, useEffect, useCallback } from 'react';
import { getAnnonces, FiltresAnnonces } from '../services/annonces';
import type { Annonce } from '../types';

export function useAnnonces(filters: FiltresAnnonces = {}) {
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAnnonces(filters);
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
