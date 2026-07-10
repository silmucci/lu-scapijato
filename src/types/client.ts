export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientFormValues {
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string;
}

export type ClientSort = 'recent' | 'firstName' | 'lastName';
