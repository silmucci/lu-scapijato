import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/StatusMessage';
import { useClientServices } from '../hooks/useClientServices';
import { deleteClient, fetchClientById } from '../services/firebase/clients';
import type { Client } from '../types/client';
import { formatDisplayDate, formatDisplayDateTime } from '../utils/date';
import { getLatestTreatmentService, getReminderState, getReminderStatusText } from '../utils/reminders';
import { getWhatsAppMessageUrl, getWhatsAppUrl } from '../utils/whatsapp';
import { ReminderActions } from '../components/ReminderActions';
import { ReminderWhatsAppAction } from '../components/ReminderWhatsAppAction';

export function ClientDetailPage() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState<Client | null>(null);
  const [isLoadingClient, setIsLoadingClient] = useState(true);
  const [clientError, setClientError] = useState<string | null>(null);
  const [reminderMessages, setReminderMessages] = useState<Record<string, string>>({});
  const { services, isLoading, error, reloadServices } = useClientServices(clientId ?? '');

  const getErrorMessage = (loadError: unknown, fallbackMessage: string) =>
    loadError instanceof Error ? loadError.message : fallbackMessage;

  useEffect(() => {
    if (!clientId) {
      setClientError('Cliente non trovata.');
      setIsLoadingClient(false);
      return;
    }

    const loadClient = async () => {
      try {
        setIsLoadingClient(true);
        setClientError(null);
        const result = await fetchClientById(clientId);
        if (!result) {
          setClientError('Cliente non trovata.');
          return;
        }
        setClient(result);
      } catch (loadError) {
        setClientError(getErrorMessage(loadError, 'Non siamo riusciti a caricare la cliente.'));
      } finally {
        setIsLoadingClient(false);
      }
    };

    void loadClient();
  }, [clientId]);

  const handleDelete = async () => {
    if (!clientId || !window.confirm("Eliminare questa cliente? L'azione non puo essere annullata.")) {
      return;
    }

    try {
      await deleteClient(clientId);
      navigate('/');
    } catch (deleteError) {
      setClientError(getErrorMessage(deleteError, 'Non siamo riusciti a eliminare la cliente.'));
    }
  };

  const reminders = useMemo(() => {
    if (!client) {
      return [];
    }

    return getReminderState(services, client);
  }, [client, services]);

  useEffect(() => {
    setReminderMessages((current) => {
      const nextMessages = reminders.reduce<Record<string, string>>((accumulator, reminder) => {
        accumulator[`${reminder.kind}-${reminder.serviceId}-${reminder.lastServiceDate}`] = current[`${reminder.kind}-${reminder.serviceId}-${reminder.lastServiceDate}`] ?? reminder.message;
        return accumulator;
      }, {});

      return nextMessages;
    });
  }, [reminders]);

  if (isLoadingClient) {
    return <LoadingState message="Caricamento cliente..." />;
  }

  if (clientError || !client) {
    return <ErrorState message={clientError ?? 'Cliente non trovata.'} />;
  }

  const whatsappUrl = getWhatsAppUrl(client.phone);

  return (
    <section className="stack-lg">
      <div className="section-header">
        <div>
          <p className="eyebrow">Scheda cliente</p>
          <h1>
            {client.firstName} {client.lastName}
          </h1>
        </div>
        <div className="inline-actions">
          <Link to={`/clients/${client.id}/edit`} className="secondary-button">
            Modifica cliente
          </Link>
          <button type="button" className="danger-button" onClick={() => void handleDelete()}>
            Elimina
          </button>
        </div>
      </div>

      <div className="details-grid">
        <article className="info-card">
          <h2>Dati cliente</h2>
          <dl>
            <div>
              <dt>Data di nascita</dt>
              <dd>{formatDisplayDate(client.birthDate)}</dd>
            </div>
            <div>
              <dt>Telefono</dt>
              <dd>
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whatsapp-link"
                    aria-label={`Apri la chat WhatsApp per ${client.firstName} ${client.lastName} al numero ${client.phone}`}
                  >
                    <span className="whatsapp-badge" aria-hidden="true">
                      <svg viewBox="0 0 24 24" className="whatsapp-icon" focusable="false">
                        <path
                          fill="currentColor"
                          d="M19.05 4.91A9.82 9.82 0 0 0 12.03 2C6.62 2 2.21 6.4 2.21 11.82c0 1.73.45 3.42 1.31 4.91L2 22l5.43-1.43a9.8 9.8 0 0 0 4.6 1.17h.01c5.41 0 9.82-4.4 9.82-9.82 0-2.62-1.02-5.08-2.81-6.99Zm-7.02 15.17h-.01a8.13 8.13 0 0 1-4.14-1.13l-.3-.18-3.22.85.86-3.14-.2-.32a8.15 8.15 0 0 1-1.25-4.33c0-4.49 3.66-8.15 8.16-8.15 2.17 0 4.21.84 5.75 2.39a8.08 8.08 0 0 1 2.38 5.77c0 4.49-3.66 8.14-8.14 8.14Zm4.47-6.09c-.24-.12-1.4-.69-1.62-.77-.22-.08-.38-.12-.54.12-.16.24-.62.77-.76.93-.14.16-.28.18-.52.06-.24-.12-1.03-.38-1.95-1.22-.72-.64-1.21-1.43-1.35-1.67-.14-.24-.01-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.19-.46-.39-.4-.54-.41h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.68 2.56 4.07 3.59.57.25 1.02.4 1.37.51.58.18 1.11.15 1.53.09.47-.07 1.4-.57 1.6-1.11.2-.55.2-1.01.14-1.11-.06-.1-.22-.16-.46-.28Z"
                        />
                      </svg>
                    </span>
                    <span>{client.phone}</span>
                  </a>
                ) : (
                  client.phone
                )}
              </dd>
            </div>
            <div>
              <dt>Creata il</dt>
              <dd>{formatDisplayDateTime(client.createdAt)}</dd>
            </div>
            <div>
              <dt>Ultima modifica</dt>
              <dd>{formatDisplayDateTime(client.updatedAt)}</dd>
            </div>
          </dl>
        </article>

        <article className="info-card">
          <div className="section-header compact">
            <div>
              <h2>Promemoria</h2>
              <p>Richiami automatici da scheda cliente per colore e I-LLUMIA.</p>
            </div>
          </div>
          {isLoading ? <LoadingState message="Controllo promemoria..." /> : null}
          {error ? <ErrorState message={error} /> : null}
          {!isLoading && !error && reminders.length === 0 ? (
            <p className="muted-text">
              Nessun promemoria attivo al momento. Il promemoria per il colore appare dopo 30 giorni, per I-LLUMIA dopo
              80 giorni.
            </p>
          ) : null}
          {!isLoading && !error && reminders.length > 0 ? (
            <div className="reminder-list">
              {reminders.map((reminder) => {
                const reminderMessage = reminderMessages[`${reminder.kind}-${reminder.serviceId}-${reminder.lastServiceDate}`] ?? reminder.message;
                const reminderWhatsappUrl = getWhatsAppMessageUrl(client.phone, reminderMessage);

                return (
                  <article key={`${reminder.kind}-${reminder.serviceId}-${reminder.lastServiceDate}`} className="reminder-card">
                    <div className="reminder-header">
                      <div>
                        <h3>{reminder.label}</h3>
                        <p className="muted-text">{reminder.description}</p>
                      </div>
                      <span className="reminder-status">{getReminderStatusText(reminder)}</span>
                    </div>
                    <dl className="reminder-meta">
                      <div>
                        <dt>Ultimo servizio</dt>
                        <dd>{formatDisplayDate(reminder.lastServiceDate)}</dd>
                      </div>
                      <div>
                        <dt>Giorni trascorsi</dt>
                        <dd>{reminder.daysSince}</dd>
                      </div>
                    </dl>
                    <label className="full-width">
                      <span>Messaggio WhatsApp</span>
                      <textarea
                        rows={4}
                        value={reminderMessage}
                        onChange={(event) =>
                          setReminderMessages((current) => ({
                            ...current,
                            [`${reminder.kind}-${reminder.serviceId}-${reminder.lastServiceDate}`]: event.target.value
                          }))
                        }
                      />
                    </label>
                    <ReminderActions clientId={client.id} reminder={reminder} onSaved={reloadServices} />
                    {reminderWhatsappUrl ? (
                      <ReminderWhatsAppAction
                        clientId={client.id}
                        reminder={reminder}
                        url={reminderWhatsappUrl}
                        onContacted={() => void reloadServices()}
                      />
                    ) : (
                      <p className="muted-text">
                        Inserisci un numero di telefono valido per inviare il messaggio su
                        WhatsApp.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          ) : null}
        </article>

        <article className="info-card full-width">
          <div className="section-header compact">
            <div>
              <h2>Storico servizi</h2>
              <p>Dal piu recente al meno recente</p>
            </div>
            <Link to={`/clients/${client.id}/services/new`} className="primary-button">
              Nuovo servizio
            </Link>
          </div>
          {!isLoading && !error ? (
            <dl className="reminder-meta">
              <div><dt>Ultimo colore</dt><dd>{formatDisplayDate(getLatestTreatmentService(services, 'color')?.serviceDate ?? '')}</dd></div>
              <div><dt>Ultimo I-LLUMIA</dt><dd>{formatDisplayDate(getLatestTreatmentService(services, 'illumia')?.serviceDate ?? '')}</dd></div>
            </dl>
          ) : null}
          {isLoading ? <LoadingState message="Caricamento servizi..." /> : null}
          {error ? <ErrorState message={error} /> : null}
          {!isLoading && !error && services.length === 0 ? (
            <p className="muted-text">Nessun servizio registrato per questa cliente.</p>
          ) : null}
          {!isLoading && !error && services.length > 0 ? (
            <div className="history-list">
              {services.map((service) => (
                <Link
                  key={service.id}
                  className="history-item"
                  to={`/clients/${client.id}/services/${service.id}/edit`}
                >
                  <div>
                    <h3>{formatDisplayDate(service.serviceDate)}</h3>
                    <p>
                      {service.baseColor || 'Colore non indicato'}
                      {service.additionalServices.length > 0
                        ? ` · ${service.additionalServices.join(', ')}`
                        : ''}
                      {service.illumiaType ? ` · I-LLUMIA ${service.illumiaType}` : ''}
                    </p>
                  </div>
                  <span>Aggiornato {formatDisplayDateTime(service.updatedAt)}</span>
                </Link>
              ))}
            </div>
          ) : null}
        </article>
      </div>
    </section>
  );
}
