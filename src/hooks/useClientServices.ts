import { useEffect, useState } from 'react';
import { fetchClientServices } from '../services/firebase/clientServices';
import type { ClientService } from '../types/service';

export function useClientServices(clientId: string) {
  const [services, setServices] = useState<ClientService[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getErrorMessage = (loadError: unknown) =>
    loadError instanceof Error
      ? loadError.message
      : 'Non siamo riusciti a caricare lo storico servizi.';

  const loadServices = async () => {
    if (!clientId) {
      setServices([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await fetchClientServices(clientId);
      setServices(result);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadServices();
  }, [clientId]);

  return { services, isLoading, error, reloadServices: loadServices };
}
