import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/StatusMessage';
import { useServicesByClient } from '../hooks/useServicesByClient';
import { ReminderActions, reminderStatusLabels } from '../components/ReminderActions';
import type { Client } from '../types/client';
import { formatDisplayDate } from '../utils/date';
import { getClientFullName } from '../utils/clients';
import { getReminderState, getReminderStatusText, type ReminderState } from '../utils/reminders';
import { getWhatsAppMessageUrl } from '../utils/whatsapp';
import { useClients } from '../hooks/useClients';
import { ReminderWhatsAppAction } from '../components/ReminderWhatsAppAction';

interface ReminderListItem {
  id: string;
  client: Client;
  reminder: ReminderState;
}

export function RemindersPage() {
  const { clients, isLoading: isLoadingClients, error: clientsError, reloadClients } = useClients();
  const { servicesByClient, isLoading: isLoadingServices, error: servicesError, reloadServices } =
    useServicesByClient(clients.map((client) => client.id));
  const [searchQuery, setSearchQuery] = useState('');
  const [messageOverrides, setMessageOverrides] = useState<Record<string, string>>({});
  const [showClosed, setShowClosed] = useState(false);

  const closedReminders: ReminderListItem[] = clients.flatMap((client) =>
    getReminderState(servicesByClient[client.id] ?? [], client, undefined, true).map((reminder) => ({
      id: `${client.id}-${reminder.kind}`, client, reminder
    })));

  const reminders = useMemo(() => {
    const items = clients.flatMap((client) => {
      const clientServices = servicesByClient[client.id] ?? [];
      return getReminderState(clientServices, client).map((reminder) => ({
        id: `${client.id}-${reminder.kind}-${reminder.serviceId}-${reminder.lastServiceDate}`,
        client,
        reminder
      }));
    });

    return items.sort((left, right) => {
      if (right.reminder.daysSince !== left.reminder.daysSince) {
        return right.reminder.daysSince - left.reminder.daysSince;
      }

      return left.client.lastName.localeCompare(right.client.lastName, 'it');
    });
  }, [clients, servicesByClient]);

  useEffect(() => {
    setMessageOverrides((current) => {
      const nextMessages = reminders.reduce<Record<string, string>>((accumulator, item) => {
        accumulator[item.id] = current[item.id] ?? item.reminder.message;
        return accumulator;
      }, {});

      return nextMessages;
    });
  }, [reminders]);

  const visibleReminders = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
    if (!normalizedQuery) {
      return reminders;
    }

    return reminders.filter((item) =>
      getClientFullName(item.client).toLocaleLowerCase().includes(normalizedQuery)
    );
  }, [reminders, searchQuery]);

  const isLoading = isLoadingClients || isLoadingServices;
  const error = clientsError || servicesError;

  return (
    <section className="stack-lg">
      <div className="section-header">
        <div>
          <p className="eyebrow">Promemoria</p>
          <h1>Clienti da ricontattare</h1>
          <p className="muted-text">
            Ordine cronologico: prima chi ha fatto il servizio piu tempo fa.
          </p>
        </div>
        <Link to="/" className="secondary-button">
          Vai alle clienti
        </Link>
      </div>

      <div className="toolbar-card">
        <label className="search-field">
          <span>Cerca cliente</span>
          <input
            placeholder="Es. Maria Rossi"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </label>
      </div>

      {isLoading ? <LoadingState message="Caricamento promemoria..." /> : null}
      {error ? (
        <div className="stack-sm">
          <ErrorState message={error} />
          <button type="button" className="secondary-button" onClick={() => { reloadClients(); reloadServices(); }}>
            Riprova
          </button>
        </div>
      ) : null}
      {!isLoading && !error && reminders.length === 0 ? (
        <EmptyState message="Nessuna cliente da ricontattare al momento." />
      ) : null}
      {!isLoading && !error && reminders.length > 0 && visibleReminders.length === 0 ? (
        <EmptyState message="Nessun promemoria trovato per la ricerca inserita." />
      ) : null}
      {!isLoading && !error ? (
        <div className="reminder-sections">
          {(['color', 'illumia'] as const).map((kind) => (
          <section key={kind} className={`info-card stack-sm reminder-section reminder-section-${kind}`} aria-labelledby={`reminders-${kind}`}>
            <div>
              <h2 id={`reminders-${kind}`}>{kind === 'color' ? 'Colore' : 'I-LLUMIA'}</h2>
              <p className="muted-text">
                {kind === 'color' ? 'Richiamo dopo 30 giorni' : 'Richiamo dopo 80 giorni'}
                {' · '}{visibleReminders.filter((item) => item.reminder.kind === kind).length} da ricontattare
              </p>
            </div>
            {visibleReminders.filter((item) => item.reminder.kind === kind).length === 0 ? (
              <p className="muted-text">Nessun promemoria in questa sezione.</p>
            ) : null}
            <div className="reminder-list">
          {visibleReminders.filter((item) => item.reminder.kind === kind).map((item) => {
            const fullName = getClientFullName(item.client);
            const message = messageOverrides[item.id] ?? item.reminder.message;
            const whatsappUrl = getWhatsAppMessageUrl(item.client.phone, message);

            return (
              <article key={item.id} className="reminder-card">
                <div className="reminder-header">
                  <div>
                    <p className="eyebrow">{item.reminder.label}</p>
                    <h2>{fullName}</h2>
                    <p className="muted-text">{item.reminder.description}</p>
                  </div>
                  <span className="reminder-status">{getReminderStatusText(item.reminder)}</span>
                </div>

                <dl className="reminder-meta">
                  <div>
                    <dt>Ultimo servizio utile</dt>
                    <dd>{formatDisplayDate(item.reminder.lastServiceDate)}</dd>
                  </div>
                  <div>
                    <dt>Giorni trascorsi</dt>
                    <dd>{item.reminder.daysSince}</dd>
                  </div>
                </dl>

                <label className="full-width">
                  <span>Messaggio WhatsApp</span>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(event) =>
                      setMessageOverrides((current) => ({
                        ...current,
                        [item.id]: event.target.value
                      }))
                    }
                  />
                </label>

                <ReminderActions clientId={item.client.id} reminder={item.reminder} onSaved={reloadServices} />
                <div className="inline-actions">
                  {whatsappUrl ? (
                    <ReminderWhatsAppAction
                      clientId={item.client.id}
                      reminder={item.reminder}
                      url={whatsappUrl}
                      onContacted={reloadServices}
                    />
                  ) : (
                    <p className="muted-text">
                      Numero non valido per l'invio diretto su WhatsApp.
                    </p>
                  )}
                  <Link to={`/clients/${item.client.id}`} className="secondary-button">
                    Apri scheda cliente
                  </Link>
                </div>
              </article>
            );
          })}
            </div>
          </section>
          ))}
        </div>
      ) : null}
      <div className="info-card stack-sm">
        <button type="button" className="secondary-button" aria-expanded={showClosed}
          onClick={() => setShowClosed((current) => !current)}>
          {showClosed ? 'Nascondi promemoria chiusi' : 'Mostra promemoria chiusi'}
        </button>
        {showClosed && !isLoading && !error ? <>
          <p className="muted-text">Chiusure relative all'ultimo servizio utile. Puoi ripristinare un promemoria chiuso per errore.</p>
          {closedReminders.filter((item) => getClientFullName(item.client).toLocaleLowerCase()
            .includes(searchQuery.trim().toLocaleLowerCase())).map((item) => (
            <article className="reminder-card stack-sm" key={item.id}>
              <h3>{getClientFullName(item.client)} - {item.reminder.label}</h3>
              <p>{formatDisplayDate(item.reminder.lastServiceDate)} - {reminderStatusLabels[item.reminder.status!]}</p>
              <ReminderActions clientId={item.client.id} reminder={item.reminder} onSaved={reloadServices} />
            </article>
          ))}
        </> : null}
      </div>
    </section>
  );
}
