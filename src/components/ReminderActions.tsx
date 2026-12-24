import { useState } from 'react';
import { resolveReminder } from '../services/firebase/clientServices';
import type { ReminderResolutionStatus } from '../types/service';
import type { ReminderState } from '../utils/reminders';

export const reminderStatusLabels = {
  contacted: 'Contattata', booked: 'Appuntamento fissato', ignored: 'Promemoria ignorato'
};

export function ReminderActions({ clientId, reminder, onSaved }: {
  clientId: string; reminder: ReminderState; onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (status: ReminderResolutionStatus | null) => {
    setSaving(true);
    setError(null);
    try {
      await resolveReminder(clientId, reminder.serviceId, reminder.kind, reminder.lastServiceDate, status);
      onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Salvataggio non riuscito. Riprova.');
    } finally { setSaving(false); }
  };
  return <div className="stack-sm" aria-busy={saving}>
    <div className="inline-actions">
      {reminder.status ? (
        <button className="secondary-button" disabled={saving} onClick={() => void save(null)}>
          Ripristina promemoria
        </button>
      ) : (<>
        <button className="secondary-button" disabled={saving} onClick={() => void save('contacted')}>
          Segna come contattata
        </button>
        <button className="secondary-button" disabled={saving} onClick={() => void save('booked')}>
          Appuntamento fissato
        </button>
        <button className="secondary-button" disabled={saving} onClick={() => void save('ignored')}>
          Ignora promemoria
        </button>
      </>)}
    </div>
    {saving ? <p className="muted-text" role="status">Salvataggio...</p> : null}
    {error ? <p className="form-error" role="alert">{error}</p> : null}
  </div>;
}
