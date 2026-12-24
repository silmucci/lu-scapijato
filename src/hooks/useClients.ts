import { useEffect, useRef, useState, useCallback } from 'react';
import { fetchClients, subscribeClients } from '../services/firebase/clients';
import type { Client } from '../types/client';
import { startAutoRefresh } from '../utils/autoRefresh';

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refreshRef = useRef<() => void>(() => {});
  const reloadClients = useCallback(() => refreshRef.current(), []);
  useEffect(() => {
    let active = true;
    let refreshing = false;
    let revision = 0;
    const accept = (result: Client[]) => {
      if (!active) return;
      revision++;
      setClients(result);
      setError(null);
      setIsLoading(false);
    };
    const fail = (reason: unknown) => {
      if (!active) return;
      setError(reason instanceof Error ? reason.message : 'Impossibile aggiornare le clienti.');
      setIsLoading(false);
    };
    const unsubscribe = subscribeClients(accept, fail);
    const refresh = async () => {
      if (refreshing) return;
      refreshing = true;
      const currentRevision = revision;
      try {
        const result = await fetchClients();
        if (revision === currentRevision) accept(result);
      } catch (reason) { if (revision === currentRevision) fail(reason); }
      finally { refreshing = false; }
    };
    refreshRef.current = () => { void refresh(); };
    void refresh();
    const stop = startAutoRefresh(() => void refresh());
    return () => { active = false; refreshRef.current = () => {}; stop(); unsubscribe(); };
  }, []);
  return { clients, isLoading, error, reloadClients };
}
