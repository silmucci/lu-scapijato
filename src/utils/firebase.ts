import { Timestamp } from 'firebase/firestore';

export function timestampToIso(value: Timestamp | string | null | undefined): string {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  return value.toDate().toISOString();
}
