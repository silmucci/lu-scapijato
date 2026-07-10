import type { Client, ClientSort } from '../types/client';

export function getClientFullName(client: Pick<Client, 'firstName' | 'lastName'>): string {
  return `${client.firstName} ${client.lastName}`.trim();
}

export function sortClients(clients: Client[], sort: ClientSort): Client[] {
  return [...clients].sort((left, right) => {
    if (sort === 'recent') {
      return right.updatedAt.localeCompare(left.updatedAt);
    }

    if (sort === 'firstName') {
      return left.firstName.localeCompare(right.firstName, 'it');
    }

    return left.lastName.localeCompare(right.lastName, 'it');
  });
}

export function filterClients(clients: Client[], query: string): Client[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) {
    return clients;
  }

  return clients.filter((client) =>
    `${client.firstName} ${client.lastName}`.toLocaleLowerCase().includes(normalizedQuery)
  );
}
