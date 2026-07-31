import type { Client } from '../types/client';
import type { ClientService } from '../types/service';
import { getDaysSince, todayIsoDate } from './date';

export const COLOR_REMINDER_DAYS = 30;
export const ILLUMIA_REMINDER_DAYS = 40;

export interface ReminderState {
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
  buildMessage: (firstName: string, daysSince: number) => string;
}

const reminderConfigs: ReminderConfig[] = [
  {
    kind: 'color',
    label: 'Promemoria colore',
    targetDays: COLOR_REMINDER_DAYS,
    description: "Sono passati almeno 30 giorni dall'ultimo colore.",
    getServiceDate: (service) => (service.baseColor.trim() ? service.serviceDate : null),
    buildMessage: (firstName, daysSince) =>
      `Ciao ${firstName}, come stai? Sono passati ${daysSince} giorni dall'ultimo colore. Se vuoi possiamo fissare il prossimo appuntamento su WhatsApp.`
  },
  {
    kind: 'illumia',
    label: 'Promemoria I-LLUMIA',
    targetDays: ILLUMIA_REMINDER_DAYS,
    description: "Sono passati almeno 40 giorni dall'ultimo I-LLUMIA.",
    getServiceDate: (service) => (service.illumiaType ? service.serviceDate : null),
    buildMessage: (firstName, daysSince) =>
      `Ciao ${firstName}, ti scrivo per ricordarti il tuo I-LLUMIA: sono passati ${daysSince} giorni dall'ultima volta. Se vuoi possiamo prenotare il prossimo appuntamento qui su WhatsApp.`
  }
];

export function getReminderState(services: ClientService[], client: Client): ReminderState[] {
  return reminderConfigs.flatMap((config) => {
    const matchingService = services.find((service) => Boolean(config.getServiceDate(service)));
    const lastServiceDate = matchingService ? config.getServiceDate(matchingService) : null;

    if (!lastServiceDate) {
      return [];
    }

    const daysSince = getDaysSince(lastServiceDate, todayIsoDate());
    if (daysSince === null || daysSince < config.targetDays) {
      return [];
    }

    return [
      {
        kind: config.kind,
        label: config.label,
        description: config.description,
        targetDays: config.targetDays,
        lastServiceDate,
        daysSince,
        daysOverdue: daysSince - config.targetDays,
        message: config.buildMessage(client.firstName, daysSince)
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
