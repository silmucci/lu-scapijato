import { useEffect, useState } from 'react';
import {
  addDoc, collection, deleteField, doc, FieldPath, onSnapshot, orderBy, query,
  serverTimestamp, updateDoc, type Timestamp
} from 'firebase/firestore';
import { db } from '../../services/firebase/config';
import type { Client } from '../../types/client';
import { getWhatsAppMessageUrl, getWhatsAppUrl, getRecipients } from '../../utils/whatsapp';
import { filterClients, sortClients } from '../../utils/clients';

interface Communication {
  id: string;
  message: string;
  createdAt: Timestamp;
  recipients: string[];
  sent: Record<string, Timestamp>;
}

const communications = collection(db, 'communications');
const formatDate = (time: Timestamp) => time.toDate().toLocaleString('it-IT', {
  dateStyle: 'short', timeStyle: 'short'
});

export function ClientMessages({ clients }: { clients: Client[] }) {
  const [draft, setDraft] = useState('');
  const [all, setAll] = useState(true);
  const [chosen, setChosen] = useState(new Set<string>());
  const [search, setSearch] = useState('');
  const [history, setHistory] = useState<Communication[]>([]);
  const [selected, setSelected] = useState('');
  const [opened, setOpened] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => onSnapshot(query(communications, orderBy('createdAt', 'desc')), snapshot => {
    setHistory(snapshot.docs.map(item => ({
      ...item.data({ serverTimestamps: 'estimate' }), id: item.id
    } as Communication)));
    setReady(true);
  }, () => {
    setReady(false);
    setError('Impossibile leggere le comunicazioni. Verifica la connessione e i permessi di Firestore.');
  }), []);

  const byId = new Map(clients.map(client => [client.id, client]));
  const { recipients, invalid, duplicates } = getRecipients(clients, all ? null : chosen);
  const current = history.find(item => item.id === selected);

  async function save(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
      setOpened('');
    } catch {
      setError('Salvataggio non riuscito. Controlla la connessione e riprova.');
    } finally {
      setBusy(false);
    }
  }

  function create() {
    void save(async () => {
      const item = await addDoc(communications, {
        message: draft.trim(), recipients, createdAt: serverTimestamp(), sent: {}
      });
      setDraft('');
      setChosen(new Set());
      setSearch('');
      setSelected(item.id);
    });
  }

  function confirmSent(item: Communication, id: string) {
    void save(() => updateDoc(doc(communications, item.id), new FieldPath('sent', id),
      item.sent[id] ? deleteField() : serverTimestamp()));
  }

  return (
    <section className="info-card stack-sm">
      <h2>Comunicazioni del salone</h2>
      <label>
        <span>Storico comunicazioni</span>
        <select value={selected} disabled={busy} onChange={event => {
          setSelected(event.target.value);
          setOpened('');
        }}>
          <option value="">Nuovo messaggio</option>
          {history.map(item => (
            <option key={item.id} value={item.id}>
              {formatDate(item.createdAt)} · {item.message.slice(0, 45)} · {Object.keys(item.sent).length}/{item.recipients.length}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!current ? (
        <>
          <label>
            <span>Messaggio WhatsApp</span>
            <textarea rows={5} value={draft} disabled={busy} placeholder="Scrivi gli auguri o un avviso del salone…"
              onChange={event => setDraft(event.target.value)} />
          </label>
          <label>
            <span>Destinatari</span>
            <select disabled={busy} value={all ? 'all' : 'chosen'} onChange={event => setAll(event.target.value === 'all')}>
              <option value="all">Tutte le clienti</option>
              <option value="chosen">Solo le clienti selezionate</option>
            </select>
          </label>
          {all ? <p className="muted-text">Tutto l’elenco, anche con una ricerca attiva.</p> : (
            <>
              <label>
                <span>Cerca per nome o cognome</span>
                <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
              </label>
              <div className="stack-sm" style={{ maxHeight: '35vh', overflowY: 'auto' }}>
                {filterClients(sortClients(clients, 'lastName'), search).map(client => (
                  <label key={client.id} className="inline-actions">
                    <input type="checkbox" style={{ width: 'auto', margin: 0 }}
                      disabled={busy || !getWhatsAppUrl(client.phone)} checked={chosen.has(client.id)}
                      onChange={event => {
                        const next = new Set(chosen);
                        if (event.target.checked) next.add(client.id);
                        else next.delete(client.id);
                        setChosen(next);
                      }} />
                    <span>{client.firstName} {client.lastName} · {getWhatsAppUrl(client.phone) ? client.phone : 'Numero non valido'}</span>
                  </label>
                ))}
                {!filterClients(clients, search).length && <p>Nessuna cliente trovata.</p>}
              </div>
              <button type="button" className="secondary-button" disabled={busy || !chosen.size}
                onClick={() => setChosen(new Set())}>Azzera selezione</button>
            </>
          )}
          <p aria-live="polite">Numeri destinatari: {recipients.length}.
            {' '}Mancanti o non validi: {invalid}. Duplicati esclusi: {duplicates}.</p>
          <p>Il salvataggio prepara l’elenco. Invia poi il testo su WhatsApp in ogni singola chat.</p>
          <button type="button" className="primary-button" disabled={!ready || busy || !draft.trim() || !recipients.length}
            onClick={create}>{busy ? 'Salvataggio…' : 'Salva e prepara gli invii'}</button>
        </>
      ) : (
        <>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{current.message}</p>
          <p>Invii confermati: {Object.keys(current.sent).length} su {current.recipients.length}</p>
          <p className="muted-text">Dopo ogni invio su WhatsApp, torna qui e premi “Messaggio inviato”.</p>
          <div className="stack-sm" style={{ maxHeight: '50vh', overflowY: 'auto' }}>
            {current.recipients.map(id => {
              const client = byId.get(id);
              const url = client && getWhatsAppMessageUrl(client.phone, current.message);
              const sent = current.sent[id];
              return (
                <div key={id} className="inline-actions">
                  <strong>{client ? `${client.firstName} ${client.lastName} · ${client.phone}` : 'Scheda non disponibile'}</strong>
                  {sent ? (
                    <>
                      <span>Confermato il {formatDate(sent)}</span>
                      <button type="button" className="secondary-button" disabled={busy}
                        onClick={() => confirmSent(current, id)}>Annulla conferma</button>
                    </>
                  ) : url ? (
                    <>
                      <a className="primary-button" href={url} target="_blank" rel="noopener noreferrer"
                        onClick={() => setOpened(id)}>Scrivi su WhatsApp</a>
                      {opened === id && <button type="button" className="secondary-button" disabled={busy}
                        onClick={() => confirmSent(current, id)}>Messaggio inviato</button>}
                    </>
                  ) : <span>Numero non disponibile</span>}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
