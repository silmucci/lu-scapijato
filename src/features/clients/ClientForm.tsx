import { useEffect, useState, type FormEvent } from 'react';
import type { ClientFormValues } from '../../types/client';

interface ClientFormProps {
  initialValues: ClientFormValues;
  onSubmit: (values: ClientFormValues) => Promise<void>;
  submitLabel: string;
}

export function ClientForm({ initialValues, onSubmit, submitLabel }: ClientFormProps) {
  const [values, setValues] = useState<ClientFormValues>(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  const updateField = (field: keyof ClientFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const getErrorMessage = (submissionError: unknown) =>
    submissionError instanceof Error ? submissionError.message : 'Non siamo riusciti a salvare la cliente.';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!values.firstName.trim() || !values.lastName.trim() || !values.phone.trim()) {
      setError('Nome, cognome e telefono sono obbligatori.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSubmit({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        birthDate: values.birthDate,
        phone: values.phone.trim()
      });
    } catch (submissionError) {
      setError(getErrorMessage(submissionError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label>
          <span>Nome *</span>
          <input
            value={values.firstName}
            onChange={(event) => updateField('firstName', event.target.value)}
          />
        </label>
        <label>
          <span>Cognome *</span>
          <input
            value={values.lastName}
            onChange={(event) => updateField('lastName', event.target.value)}
          />
        </label>
        <label>
          <span>Data di nascita</span>
          <input
            type="date"
            value={values.birthDate}
            onChange={(event) => updateField('birthDate', event.target.value)}
          />
        </label>
        <label>
          <span>Telefono *</span>
          <input
            value={values.phone}
            onChange={(event) => updateField('phone', event.target.value)}
          />
        </label>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <button type="submit" className="primary-button" disabled={isSubmitting}>
        {isSubmitting ? 'Salvataggio...' : submitLabel}
      </button>
    </form>
  );
}
