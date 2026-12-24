import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchClientServices, subscribeClientServices } from '../services/firebase/clientServices';
import type { ClientService } from '../types/service';
import { startAutoRefresh } from '../utils/autoRefresh';

export function useServicesByClient(clientIds: string[]) {
  const idsKey = JSON.stringify([...new Set(clientIds)].sort());
  const [servicesByClient, setServicesByClient] = useState<Record<string, ClientService[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refreshRef = useRef<() => void>(() => {});
  const reloadServices = useCallback(() => refreshRef.current(), []);

  useEffect(() => {
    const ids = JSON.parse(idsKey) as string[];
    let active = true;
    let refreshing = false;
    const received = new Set<string>();
    const revisions = new Map<string, number>();
    const errors = new Map<string, string>();
    setServicesByClient({});
    setError(null);
    setIsLoading(ids.length > 0);
    const reportError = (id: string, reason: unknown) => {
      if (!active) return;
      errors.set(id, reason instanceof Error ? reason.message : 'Impossibile aggiornare lo storico servizi.');
      setError([...errors.values()][0]);
      setIsLoading(false);
    };
    const accept = (id: string, services: ClientService[]) => {
      if (!active) return;
      revisions.set(id, (revisions.get(id) ?? 0) + 1);
      received.add(id);
      errors.delete(id);
      setServicesByClient((current) => ({ ...current, [id]: services }));
      setError([...errors.values()][0] ?? null);
      setIsLoading(received.size < ids.length && errors.size === 0);
    };
    const unsubscribes = ids.map((id) => subscribeClientServices(id,
      (services) => accept(id, services), (reason) => reportError(id, reason)));
    const refresh = async () => {
      if (refreshing) return;
      refreshing = true;
      await Promise.all(ids.map(async (id) => {
        const revision = revisions.get(id) ?? 0;
        try {
          const services = await fetchClientServices(id);
          // A newer snapshot must win over an older request completing late.
          if ((revisions.get(id) ?? 0) === revision) accept(id, services);
        } catch (reason) {
          if ((revisions.get(id) ?? 0) === revision) reportError(id, reason);
        }
      }));
      refreshing = false;
    };
    refreshRef.current = () => { void refresh(); };
    void refresh();
    const stopRefresh = startAutoRefresh(() => void refresh());
    return () => {
      active = false;
      refreshRef.current = () => {};
      stopRefresh();
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [idsKey]);

  return { servicesByClient, isLoading, error, reloadServices };
}
