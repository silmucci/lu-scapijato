import { useEffect, useState } from 'react';
import { fetchClients } from '../services/firebase/clients';
import type { Client } from '../types/client';

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getErrorMessage = (loadError: unknown) =>
    loadError instanceof Error
      ? loadError.message
      : 'Non siamo riusciti a caricare le clienti. Riprova tra poco.';

  const loadClients = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await fetchClients();
      setClients(result);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadClients();
  }, []);

  return { clients, isLoading, error, reloadClients: loadClients };
}
