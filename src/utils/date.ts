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

function toUtcDate(dateString: string): Date | null {
  if (!dateString) {
    return null;
  }

  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) {
    return null;
  }

  return new Date(Date.UTC(year, month - 1, day));
}

export function getDaysSince(dateString: string, referenceDate = todayIsoDate()): number | null {
  const targetDate = toUtcDate(dateString);
  const comparisonDate = toUtcDate(referenceDate);

  if (!targetDate || !comparisonDate) {
    return null;
  }

  const millisecondsPerDay = 1000 * 60 * 60 * 24;
  return Math.floor((comparisonDate.getTime() - targetDate.getTime()) / millisecondsPerDay);
}
