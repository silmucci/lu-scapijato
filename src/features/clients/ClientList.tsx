import { Link } from 'react-router-dom';
import type { Client } from '../../types/client';
import { formatDisplayDateTime } from '../../utils/date';
import { getClientFullName } from '../../utils/clients';

interface ClientListProps {
  clients: Client[];
}

export function ClientList({ clients }: ClientListProps) {
  return (
    <div className="card-grid">
      {clients.map((client) => (
        <Link key={client.id} className="client-card" to={`/clients/${client.id}`}>
          <div>
            <h3>{getClientFullName(client)}</h3>
            <p>{client.phone}</p>
          </div>
          <span>Ultima modifica: {formatDisplayDateTime(client.updatedAt)}</span>
        </Link>
      ))}
    </div>
  );
}
