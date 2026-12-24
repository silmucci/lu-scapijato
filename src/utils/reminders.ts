import type { Client } from '../types/client';
import type { ClientService, ReminderResolutionStatus } from '../types/service';
import { getDaysSince, todayIsoDate } from './date';

export const COLOR_REMINDER_DAYS = 30;
export const ILLUMIA_REMINDER_DAYS = 80;

export interface ReminderState {
  status?: ReminderResolutionStatus;
  serviceId: string;
  kind: 'color' | 'illumia';
  label: string;
  description: string;
  targetDays: number;
  lastServiceDate: string;
  daysSince: number;
  daysOverdue: number;
  message: string;
}

interface ReminderConfig {
  kind: ReminderState['kind'];
  label: string;
  targetDays: number;
  description: string;
  getServiceDate: (service: ClientService) => string | null;
  treatment: string;
}

function buildMessage(treatment: string, daysSince: number): string {
  return `Ciao, siamo Lu Scapijato!

È passato un po’ di tempo dal tuo ultimo appuntamento in salone. Sono passati ${daysSince} giorni dal tuo ultimo ${treatment}.

Se è arrivato il momento di rinnovare il tuo colore o il tuo look, saremo felici di prenderci nuovamente cura dei tuoi capelli.

Per fissare il tuo prossimo appuntamento, contattaci al numero 0765/279555

Desideriamo ringraziarti per il tempo che ci dedichi e per la fiducia che continui a dimostrarci.

Ti aspettiamo!

Il team Lu Scapijato 💗`;
}

const reminderConfigs: ReminderConfig[] = [
  {
    kind: 'color',
    label: 'Promemoria colore',
    targetDays: COLOR_REMINDER_DAYS,
    description: "Sono passati almeno 30 giorni dall'ultimo colore.",
    getServiceDate: (service) =>
      (service.baseColor.trim() || service.lengthsColor.trim() || service.toning?.trim() || service.formula?.trim() || service.illumiaType
        ? service.serviceDate : null),
    treatment: 'colore'
  },
  {
    kind: 'illumia',
    label: 'Promemoria I-LLUMIA',
    targetDays: ILLUMIA_REMINDER_DAYS,
    description: "Sono passati almeno 80 giorni dall'ultimo I-LLUMIA.",
    getServiceDate: (service) => (service.illumiaType ? service.serviceDate : null),
    treatment: 'trattamento I-LLUMIA'
  }
];

export function getLatestTreatmentService(
  services: ClientService[], kind: ReminderState['kind'], referenceDate = todayIsoDate()
): ClientService | undefined {
  // Use the treatment date, even when records are entered or returned out of order.
  const latestServices = services.filter((service) => {
    const days = getDaysSince(service.serviceDate, referenceDate);
    return days !== null && days >= 0;
  }).sort((left, right) =>
    right.serviceDate.localeCompare(left.serviceDate) || right.createdAt.localeCompare(left.createdAt) || right.id.localeCompare(left.id)
  );

  const config = reminderConfigs.find((item) => item.kind === kind)!;
  return latestServices.find((service) => Boolean(config.getServiceDate(service)));
}

export function getReminderState(
  services: ClientService[], _client: Client, referenceDate = todayIsoDate(), closed = false
): ReminderState[] {
  return reminderConfigs.flatMap((config) => {
    const matchingService = getLatestTreatmentService(services, config.kind, referenceDate);
    const lastServiceDate = matchingService ? config.getServiceDate(matchingService) : null;

    if (!matchingService || !lastServiceDate) {
      return [];
    }

    const resolution = matchingService.reminderResolutions?.[config.kind];
    const status = resolution?.serviceDate === lastServiceDate ? resolution.status
      : matchingService.reminderContactedDates?.[config.kind] === lastServiceDate ? 'contacted' : undefined;
    if (Boolean(status) !== closed) return [];

    const daysSince = getDaysSince(lastServiceDate, referenceDate);
    if (daysSince === null || daysSince < config.targetDays) {
      return [];
    }

    return [
      {
        status,
        serviceId: matchingService.id,
        kind: config.kind,
        label: config.label,
        description: config.description,
        targetDays: config.targetDays,
        lastServiceDate,
        daysSince,
        daysOverdue: daysSince - config.targetDays,
        message: buildMessage(config.treatment, daysSince)
      }
    ];
  });
}

export function getReminderStatusText(reminder: ReminderState): string {
  if (reminder.daysOverdue === 0) {
    return `Da contattare oggi: ${reminder.targetDays} giorni esatti`;
  }

  if (reminder.daysOverdue === 1) {
    return 'In ritardo di 1 giorno';
  }

  return `In ritardo di ${reminder.daysOverdue} giorni`;
}
