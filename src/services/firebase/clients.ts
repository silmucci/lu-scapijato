import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import type { Client, ClientFormValues } from '../../types/client';
import { withTimeout } from '../../utils/async';
import { timestampToIso } from '../../utils/firebase';
import { db } from './config';

const clientsCollection = collection(db, 'clients');

function mapClient(id: string, data: Record<string, unknown>): Client {
  return {
    id,
    firstName: String(data.firstName ?? ''),
    lastName: String(data.lastName ?? ''),
    birthDate: String(data.birthDate ?? ''),
    phone: String(data.phone ?? ''),
    createdAt: timestampToIso((data.createdAt as never) ?? null),
    updatedAt: timestampToIso((data.updatedAt as never) ?? null)
  };
}

export async function fetchClients(): Promise<Client[]> {
  const snapshot = await withTimeout(
    getDocsFromServer(query(clientsCollection, orderBy('updatedAt', 'desc'))),
    10000,
    'Il caricamento delle clienti sta impiegando troppo tempo. Controlla la connessione o Firestore.'
  );
  return snapshot.docs.map((document) => mapClient(document.id, document.data()));
}

export async function fetchClientById(clientId: string): Promise<Client | null> {
  const snapshot = await withTimeout(
    getDocFromServer(doc(db, 'clients', clientId)),
    10000,
    'Il caricamento della cliente sta impiegando troppo tempo. Controlla la connessione o Firestore.'
  );
  if (!snapshot.exists()) {
    return null;
  }

  return mapClient(snapshot.id, snapshot.data());
}

export async function createClient(values: ClientFormValues): Promise<string> {
  const created = await withTimeout(
    addDoc(clientsCollection, {
      ...values,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }),
    15000,
    'Il salvataggio sta impiegando troppo tempo. Verifica login, connessione e regole Firestore.'
  );

  return created.id;
}

export async function updateClient(clientId: string, values: ClientFormValues): Promise<void> {
  await withTimeout(
    updateDoc(doc(db, 'clients', clientId), {
      ...values,
      updatedAt: serverTimestamp()
    }),
    15000,
    'L’aggiornamento sta impiegando troppo tempo. Verifica login, connessione e regole Firestore.'
  );
}

export async function deleteClient(clientId: string): Promise<void> {
  await withTimeout(
    deleteDoc(doc(db, 'clients', clientId)),
    10000,
    'L’eliminazione sta impiegando troppo tempo. Verifica login, connessione e regole Firestore.'
  );
}

export function subscribeClients(onData: (clients: Client[]) => void, onError: (error: Error) => void) {
  return onSnapshot(query(clientsCollection, orderBy('updatedAt', 'desc')),
    { includeMetadataChanges: true }, (snapshot) => {
      if (!snapshot.metadata.fromCache) {
        onData(snapshot.docs.map((document) => mapClient(document.id, document.data())));
      }
    }, onError);
}
