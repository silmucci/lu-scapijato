import {
  addDoc,
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  onSnapshot,
  deleteDoc,
  deleteField,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import type { ClientService, ServiceFormValues, ReminderKind, ReminderResolutionStatus } from '../../types/service';
import { withTimeout } from '../../utils/async';
import { timestampToIso } from '../../utils/firebase';
import { db } from './config';

function getServicesCollection(clientId: string) {
  return collection(db, 'clients', clientId, 'services');
}

function mapService(id: string, data: Record<string, unknown>): ClientService {
  return {
    id,
    reminderResolutions: (data.reminderResolutions as ClientService['reminderResolutions']) ?? {},
    reminderContactedDates: (data.reminderContactedDates as ClientService['reminderContactedDates']) ?? {},
    serviceDate: String(data.serviceDate ?? ''),
    hairThickness: (data.hairThickness as ClientService['hairThickness']) ?? 'medio',
    hairMovement: (data.hairMovement as ClientService['hairMovement']) ?? 'liscio',
    whiteHairPercentage: (data.whiteHairPercentage as ClientService['whiteHairPercentage']) ?? '0%',
    baseColor: String(data.baseColor ?? ''),
    lengthsColor: String(data.lengthsColor ?? ''),
    toning: String(data.toning ?? ''),
    illumiaType: (data.illumiaType as ClientService['illumiaType']) ?? '',
    formula: String(data.formula ?? ''),
    treatments: Array.isArray(data.treatments) ? (data.treatments as ClientService['treatments']) : [],
    treatmentProduct: String(data.treatmentProduct ?? ''),
    additionalServices: Array.isArray(data.additionalServices)
      ? (data.additionalServices as ClientService['additionalServices'])
      : [],
    notes: String(data.notes ?? ''),
    createdAt: timestampToIso((data.createdAt as never) ?? null),
    updatedAt: timestampToIso((data.updatedAt as never) ?? null)
  };
}

export async function markReminderContacted(
  clientId: string,
  serviceId: string,
  kind: 'color' | 'illumia',
  serviceDate: string
): Promise<void> {
  await resolveReminder(clientId, serviceId, kind, serviceDate, 'contacted');
}

export async function resolveReminder(
  clientId: string, serviceId: string, kind: ReminderKind,
  serviceDate: string, status: ReminderResolutionStatus | null
): Promise<void> {
  await withTimeout(updateDoc(doc(db, 'clients', clientId, 'services', serviceId), {
    [`reminderResolutions.${kind}`]: status
      ? { serviceDate, status, closedAt: new Date().toISOString() } : deleteField(),
    [`reminderContactedDates.${kind}`]: deleteField()
  }), 10000, 'Non è stato possibile aggiornare il promemoria. Riprova.');
}

export function subscribeClientServices(
  clientId: string, onData: (services: ClientService[]) => void, onError: (error: Error) => void
) {
  return onSnapshot(query(getServicesCollection(clientId), orderBy('serviceDate', 'desc')),
    { includeMetadataChanges: true }, (snapshot) => {
      // Wait for server confirmation instead of presenting an obsolete cache as current.
      if (!snapshot.metadata.fromCache) {
        onData(snapshot.docs.map((document) => mapService(document.id, document.data())));
      }
    }, onError);
}

export async function deleteClientService(clientId: string, serviceId: string): Promise<void> {
  await withTimeout(deleteDoc(doc(db, 'clients', clientId, 'services', serviceId)),
    10000, 'Non è stato possibile eliminare il servizio. Riprova.');
}

async function touchClient(clientId: string) {
  await withTimeout(
    updateDoc(doc(db, 'clients', clientId), {
      updatedAt: serverTimestamp()
    }),
    10000,
    'Lâ€™aggiornamento finale della cliente sta impiegando troppo tempo.'
  );
}

export async function fetchClientServices(clientId: string): Promise<ClientService[]> {
  const snapshot = await withTimeout(
    getDocsFromServer(query(getServicesCollection(clientId), orderBy('serviceDate', 'desc'))),
    10000,
    'Il caricamento dello storico servizi sta impiegando troppo tempo. Controlla la connessione o Firestore.'
  );
  return snapshot.docs.map((document) => mapService(document.id, document.data()));
}

export async function fetchClientServiceById(
  clientId: string,
  serviceId: string
): Promise<ClientService | null> {
  const snapshot = await withTimeout(
    getDocFromServer(doc(db, 'clients', clientId, 'services', serviceId)),
    10000,
    'Il caricamento del servizio sta impiegando troppo tempo. Controlla la connessione o Firestore.'
  );
  if (!snapshot.exists()) {
    return null;
  }

  return mapService(snapshot.id, snapshot.data());
}

export async function createClientService(
  clientId: string,
  values: ServiceFormValues
): Promise<string> {
  const created = await withTimeout(
    addDoc(getServicesCollection(clientId), {
      ...values,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }),
    15000,
    'Il salvataggio del servizio sta impiegando troppo tempo. Verifica login, connessione e regole Firestore.'
  );

  await touchClient(clientId);
  return created.id;
}

export async function updateClientService(
  clientId: string,
  serviceId: string,
  values: ServiceFormValues
): Promise<void> {
  await withTimeout(
    updateDoc(doc(db, 'clients', clientId, 'services', serviceId), {
      ...values,
      updatedAt: serverTimestamp()
    }),
    15000,
    'Lâ€™aggiornamento del servizio sta impiegando troppo tempo. Verifica login, connessione e regole Firestore.'
  );

  await touchClient(clientId);
}
