import type { ClientService } from '../types/service';
import { useServicesByClient } from './useServicesByClient';

const emptyServices: ClientService[] = [];

export function useClientServices(clientId: string) {
  const { servicesByClient, ...state } = useServicesByClient(clientId ? [clientId] : []);
  return { ...state, services: servicesByClient[clientId] ?? emptyServices };
}
