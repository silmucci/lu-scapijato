export function formatDisplayDate(dateString: string): string {
  if (!dateString) {
    return '-';
  }

  return new Intl.DateTimeFormat('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date(dateString));
}

export function formatDisplayDateTime(dateString: string): string {
  if (!dateString) {
    return '-';
  }

  return new Intl.DateTimeFormat('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(dateString));
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
