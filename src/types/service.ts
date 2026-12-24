export type HairThickness = 'sottile' | 'medio' | 'grosso';
export type HairMovement = 'liscio' | 'ondulato' | 'riccio';
export type WhiteHairPercentage = '0%' | '25%' | '50%' | 'oltre 50%';
export type IllumiaOption = 'Base' | 'Touch' | 'Baby' | 'Ombre' | 'Color';
export type TreatmentOption = 'Idratazione' | 'Ricostruzione' | 'Cute' | 'Lucentezza' | 'Altro';
export type AdditionalServiceOption = 'Taglio' | 'Piega' | 'Acconciatura' | 'Altro';

export type ReminderKind = 'color' | 'illumia';
export type ReminderResolutionStatus = 'contacted' | 'booked' | 'ignored';
export interface ReminderResolution {
  serviceDate: string;
  status: ReminderResolutionStatus;
  closedAt: string;
}

export interface ClientService {
  reminderResolutions?: Partial<Record<ReminderKind, ReminderResolution>>;
  id: string;
  reminderContactedDates?: Partial<Record<'color' | 'illumia', string>>;
  serviceDate: string;
  hairThickness: HairThickness;
  hairMovement: HairMovement;
  whiteHairPercentage: WhiteHairPercentage;
  baseColor: string;
  lengthsColor: string;
  toning: string;
  illumiaType: IllumiaOption | '';
  formula: string;
  treatments: TreatmentOption[];
  treatmentProduct: string;
  additionalServices: AdditionalServiceOption[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceFormValues {
  serviceDate: string;
  hairThickness: HairThickness;
  hairMovement: HairMovement;
  whiteHairPercentage: WhiteHairPercentage;
  baseColor: string;
  lengthsColor: string;
  toning: string;
  illumiaType: IllumiaOption | '';
  formula: string;
  treatments: TreatmentOption[];
  treatmentProduct: string;
  additionalServices: AdditionalServiceOption[];
  notes: string;
}
