import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState, LoadingState } from '../components/StatusMessage';
import { ServiceForm } from '../features/services/ServiceForm';
import {
  createClientService,
  deleteClientService,
  fetchClientServiceById,
  updateClientService
} from '../services/firebase/clientServices';
import type { ServiceFormValues } from '../types/service';
import { todayIsoDate } from '../utils/date';

const emptyValues: ServiceFormValues = {
  serviceDate: todayIsoDate(),
  hairThickness: 'medio',
  hairMovement: 'liscio',
  whiteHairPercentage: '0%',
  baseColor: '',
  lengthsColor: '',
  toning: '',
  illumiaType: '',
  formula: '',
  treatments: [],
  treatmentProduct: '',
  additionalServices: [],
  notes: ''
};

interface ServiceFormPageProps {
  mode: 'create' | 'edit';
}

export function ServiceFormPage({ mode }: ServiceFormPageProps) {
  const { clientId, serviceId } = useParams();
  const navigate = useNavigate();
  const [initialValues, setInitialValues] = useState<ServiceFormValues>(emptyValues);
  const [isLoading, setIsLoading] = useState(mode === 'edit');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'edit' || !clientId || !serviceId) {
      return;
    }

    const loadService = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const service = await fetchClientServiceById(clientId, serviceId);
        if (!service) {
          setError('Servizio non trovato.');
          return;
        }

        setInitialValues({
          serviceDate: service.serviceDate,
          hairThickness: service.hairThickness,
          hairMovement: service.hairMovement,
          whiteHairPercentage: service.whiteHairPercentage,
          baseColor: service.baseColor,
          lengthsColor: service.lengthsColor,
          toning: service.toning,
          illumiaType: service.illumiaType,
          formula: service.formula,
          treatments: service.treatments,
          treatmentProduct: service.treatmentProduct,
          additionalServices: service.additionalServices,
          notes: service.notes
        });
      } catch {
        setError('Non siamo riusciti a caricare il servizio.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadService();
  }, [clientId, mode, serviceId]);

  const handleSubmit = async (values: ServiceFormValues) => {
    if (!clientId) {
      return;
    }

    if (mode === 'create') {
      await createClientService(clientId, values);
    } else if (serviceId) {
      await updateClientService(clientId, serviceId, values);
    }

    navigate(`/clients/${clientId}`);
  };

  const handleDelete = async () => {
    if (!clientId || !serviceId || isDeleting || !window.confirm('Eliminare questo servizio dallo storico?')) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteClientService(clientId, serviceId);
      navigate(`/clients/${clientId}`);
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : 'Eliminazione non riuscita.');
    } finally { setIsDeleting(false); }
  };

  return (
    <section className="stack-lg">
      <div className="section-header">
        <div>
          <p className="eyebrow">Scheda servizio</p>
          <h1>{mode === 'create' ? 'Nuovo servizio' : 'Modifica servizio'}</h1>
        </div>
        <Link to={clientId ? `/clients/${clientId}` : '/'} className="secondary-button">
          Torna alla cliente
        </Link>
      </div>

      {isLoading ? <LoadingState message="Caricamento servizio..." /> : null}
      {error ? <ErrorState message={error} /> : null}
      {deleteError ? <ErrorState message={deleteError} /> : null}
      {mode === 'edit' && !isLoading && !error ? (
        <button type="button" className="danger-button" disabled={isDeleting} onClick={() => void handleDelete()}>
          {isDeleting ? 'Eliminazione...' : 'Elimina servizio'}
        </button>
      ) : null}
      {!isLoading && !error ? (
        <ServiceForm
          initialValues={initialValues}
          onSubmit={handleSubmit}
          submitLabel={mode === 'create' ? 'Crea servizio' : 'Salva servizio'}
        />
      ) : null}
    </section>
  );
}
