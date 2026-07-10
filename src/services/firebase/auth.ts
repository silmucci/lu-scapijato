import {
  type AuthError,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User
} from 'firebase/auth';
import { auth } from './config';

export function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function logoutUser() {
  return signOut(auth);
}

export function observeAuthState(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export function getFirebaseAuthErrorMessage(error: unknown): string {
  const authError = error as AuthError | undefined;

  switch (authError?.code) {
    case 'auth/invalid-credential':
      return 'Email o password non corretti.';
    case 'auth/user-not-found':
      return 'Questo utente non esiste in Firebase Authentication.';
    case 'auth/wrong-password':
      return 'Password non corretta.';
    case 'auth/invalid-email':
      return 'L’indirizzo email non è valido.';
    case 'auth/user-disabled':
      return 'Questo account è stato disattivato.';
    case 'auth/too-many-requests':
      return 'Troppi tentativi di accesso. Attendi qualche minuto e riprova.';
    case 'auth/network-request-failed':
      return 'Connessione non disponibile. Controlla internet e riprova.';
    case 'auth/operation-not-allowed':
      return 'Il login Email/Password non è attivo nel progetto Firebase.';
    default:
      return 'Accesso non disponibile. Controlla Firebase Authentication e le credenziali.';
  }
}
