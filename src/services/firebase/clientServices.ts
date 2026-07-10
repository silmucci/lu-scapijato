import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import type { ClientService, ServiceFormValues } from '../../types/service';
import { withTimeout } from '../../utils/async';
import { timestampToIso } from '../../utils/firebase';
import { db } from './config';

function getServicesCollection(clientId: string) {
  return collection(db, 'clients', clientId, 'services');
}

function mapService(id: string, data: Record<string, unknown>): ClientService {
  return {
    id,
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

async function touchClient(clientId: string) {
  await withTimeout(
    updateDoc(doc(db, 'clients', clientId), {
      updatedAt: serverTimestamp()
    }),
    10000,
    'L’aggiornamento finale della cliente sta impiegando troppo tempo.'
  );
}

export async function fetchClientServices(clientId: string): Promise<ClientService[]> {
  const snapshot = await withTimeout(
    getDocs(query(getServicesCollection(clientId), orderBy('serviceDate', 'desc'))),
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
    getDoc(doc(db, 'clients', clientId, 'services', serviceId)),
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
    'L’aggiornamento del servizio sta impiegando troppo tempo. Verifica login, connessione e regole Firestore.'
  );

  await touchClient(clientId);
}
