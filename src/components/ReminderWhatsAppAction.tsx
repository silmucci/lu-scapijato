import { useState } from 'react';
import { markReminderContacted } from '../services/firebase/clientServices';
import type { ReminderState } from '../utils/reminders';

interface Props {
  clientId: string;
  reminder: ReminderState;
  url: string;
  onContacted: () => void;
}

export function ReminderWhatsAppAction({ clientId, reminder, url, onContacted }: Props) {
  const [opened, setOpened] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const complete = async () => {
    setSaving(true);
    setError(null);
    try {
      await markReminderContacted(clientId, reminder.serviceId, reminder.kind, reminder.lastServiceDate);
      onContacted();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Salvataggio non riuscito. Riprova.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack-sm">
      <div className="inline-actions">
        <a href={url} target="_blank" rel="noopener noreferrer" className="primary-button"
          onClick={() => setOpened(true)}>
          Scrivi su WhatsApp
        </a>
        {opened ? (
          <button type="button" className="secondary-button" disabled={saving} onClick={() => void complete()}>
            {saving ? 'Salvataggio...' : 'Messaggio inviato'}
          </button>
        ) : null}
      </div>
      {opened ? <p className="muted-text">Dopo l’invio, premi “Messaggio inviato” per rimuovere il promemoria.</p> : null}
      {error ? <p role="alert" className="form-error">{error}</p> : null}
    </div>
  );
}
