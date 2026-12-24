import { Link } from 'react-router-dom';
import { ClientList } from '../features/clients/ClientList';
import { useClients } from '../hooks/useClients';
import type { ClientSort } from '../types/client';
import { filterClients, sortClients } from '../utils/clients';
import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusMessage';

export function ClientsPage() {
  const { clients, isLoading, error, reloadClients } = useClients();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ClientSort>('recent');

  const visibleClients = filterClients(sortClients(clients, sortBy), searchQuery);

  return (
    <section className="stack-lg">
      <div className="section-header">
        <div>
          <p className="eyebrow">Clienti</p>
          <h1>Elenco clienti</h1>
          <p className="muted-text">Totale schede clienti: {clients.length}</p>
        </div>
        <div className="inline-actions">
          <Link to="/reminders" className="secondary-button">
            Apri promemoria
          </Link>
          <Link to="/clients/new" className="primary-button">
            Nuova cliente
          </Link>
        </div>
      </div>

      <div className="toolbar-card">
        <label className="search-field">
          <span>Cerca per nome o cognome</span>
          <input
            placeholder="Es. Maria Rossi"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </label>
        <label>
          <span>Ordina per</span>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value as ClientSort)}>
            <option value="recent">Clienti recenti</option>
            <option value="firstName">Nome A-Z</option>
            <option value="lastName">Cognome A-Z</option>
          </select>
        </label>
      </div>

      {isLoading ? <LoadingState message="Caricamento clienti..." /> : null}
      {error ? (
        <div className="stack-sm">
          <ErrorState message={error} />
          <button type="button" className="secondary-button" onClick={() => void reloadClients()}>
            Riprova
          </button>
        </div>
      ) : null}
      {!isLoading && !error && clients.length === 0 ? (
        <EmptyState message="Nessuna cliente presente. Inizia creando la prima scheda." />
      ) : null}
      {!isLoading && !error && clients.length > 0 && visibleClients.length === 0 ? (
        <EmptyState message="Nessun risultato per la ricerca inserita." />
      ) : null}
      {!isLoading && !error && visibleClients.length > 0 ? <ClientList clients={visibleClients} /> : null}
    </section>
  );
}
