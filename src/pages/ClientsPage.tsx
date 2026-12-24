import { Link } from 'react-router-dom';
import { ClientMessages } from '../features/clients/ClientMessages';
import { ClientList } from '../features/clients/ClientList';
import { useClients } from '../hooks/useClients';
import { useServicesByClient } from '../hooks/useServicesByClient';
import type { ClientSort } from '../types/client';
import { filterClients, sortClients } from '../utils/clients';
import { getReminderState } from '../utils/reminders';
import { useMemo, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusMessage';

export function ClientsPage() {
  const { clients, isLoading, error, reloadClients } = useClients();
  const [searchQuery, setSearchQuery] = useState('');
  const [showMessages, setShowMessages] = useState(false);
  const [sortBy, setSortBy] = useState<ClientSort>('recent');
  const { servicesByClient, isLoading: isLoadingDeadlines, error: deadlinesError } =
    useServicesByClient(clients.map((client) => client.id));

  const deadlineSummary = useMemo(() => {
    const reminders = clients.flatMap((client) =>
      getReminderState(servicesByClient[client.id] ?? [], client)
    );
    return {
      color: reminders.filter((reminder) => reminder.kind === 'color').length,
      illumia: reminders.filter((reminder) => reminder.kind === 'illumia').length
    };
  }, [clients, servicesByClient]);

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
          <button type="button" className="secondary-button" aria-expanded={showMessages}
            onClick={() => setShowMessages(!showMessages)}>
            {showMessages ? 'Chiudi comunicazioni' : 'Messaggi alle clienti'}
          </button>
          <Link to="/reminders" className="secondary-button">
            Apri promemoria
          </Link>
          <Link to="/clients/new" className="primary-button">
            Nuova cliente
          </Link>
        </div>
      </div>

      {showMessages && !isLoading && !error && <ClientMessages clients={clients} />}
      {!isLoading && !error ? (
        <div className="reminder-sections" aria-label="Promemoria per servizio">
          {(['color', 'illumia'] as const).map((kind) => (
            <article key={kind} className={`info-card reminder-section reminder-section-${kind}`}>
              <p className="eyebrow">Promemoria</p>
              <h2>{kind === 'color' ? 'Colore' : 'I-LLUMIA'}</h2>
              <p className="muted-text">{kind === 'color' ? 'Scadenza dopo 30 giorni' : 'Scadenza dopo 80 giorni'}</p>
              <p>{deadlinesError ? 'Aggiornamento non riuscito' : isLoadingDeadlines ? 'Controllo in corso...' : `${deadlineSummary[kind]} comunicazioni da inviare`}</p>
              <Link to={`/reminders#reminders-${kind}`} className="secondary-button">
                {kind === 'color' ? 'Apri promemoria colore' : 'Apri promemoria I-LLUMIA'}
              </Link>
            </article>
          ))}
        </div>
      ) : null}

      {deadlinesError ? <ErrorState message={deadlinesError} /> : null}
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
