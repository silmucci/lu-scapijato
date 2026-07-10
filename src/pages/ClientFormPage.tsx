import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ClientForm } from '../features/clients/ClientForm';
import { createClient, fetchClientById, updateClient } from '../services/firebase/clients';
import type { ClientFormValues } from '../types/client';
import { ErrorState, LoadingState } from '../components/StatusMessage';

const emptyValues: ClientFormValues = {
  firstName: '',
  lastName: '',
  birthDate: '',
  phone: ''
};

interface ClientFormPageProps {
  mode: 'create' | 'edit';
}

export function ClientFormPage({ mode }: ClientFormPageProps) {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [initialValues, setInitialValues] = useState<ClientFormValues>(emptyValues);
  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [error, setError] = useState<string | null>(null);

  const getErrorMessage = (loadError: unknown, fallbackMessage: string) =>
    loadError instanceof Error ? loadError.message : fallbackMessage;

  useEffect(() => {
    if (mode !== 'edit' || !clientId) {
      return;
    }

    const loadClient = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const client = await fetchClientById(clientId);
        if (!client) {
          setError('Cliente non trovata.');
          return;
        }

        setInitialValues({
          firstName: client.firstName,
          lastName: client.lastName,
          birthDate: client.birthDate,
          phone: client.phone
        });
      } catch (loadError) {
        setError(getErrorMessage(loadError, 'Non siamo riusciti a caricare la scheda cliente.'));
      } finally {
        setIsLoading(false);
      }
    };

    void loadClient();
  }, [clientId, mode]);

  const handleSubmit = async (values: ClientFormValues) => {
    if (mode === 'create') {
      const newClientId = await createClient(values);
      navigate(`/clients/${newClientId}`);
      return;
    }

    if (!clientId) {
      return;
    }

    await updateClient(clientId, values);
    navigate(`/clients/${clientId}`);
  };

  return (
    <section className="stack-lg">
      <div className="section-header">
        <div>
          <p className="eyebrow">Scheda cliente</p>
          <h1>{mode === 'create' ? 'Nuova cliente' : 'Modifica cliente'}</h1>
        </div>
        <Link to={clientId ? `/clients/${clientId}` : '/'} className="secondary-button">
          Annulla
        </Link>
      </div>

      {isLoading ? <LoadingState message="Caricamento scheda cliente..." /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!isLoading && !error ? (
        <ClientForm
          initialValues={initialValues}
          onSubmit={handleSubmit}
          submitLabel={mode === 'create' ? 'Crea cliente' : 'Salva modifiche'}
        />
      ) : null}
    </section>
  );
}
