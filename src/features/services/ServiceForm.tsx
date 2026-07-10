import { useEffect, useState, type FormEvent } from 'react';
import type {
  AdditionalServiceOption,
  HairMovement,
  HairThickness,
  IllumiaOption,
  ServiceFormValues,
  TreatmentOption,
  WhiteHairPercentage
} from '../../types/service';

const thicknessOptions: HairThickness[] = ['sottile', 'medio', 'grosso'];
const movementOptions: HairMovement[] = ['liscio', 'ondulato', 'riccio'];
const whiteHairOptions: WhiteHairPercentage[] = ['0%', '25%', '50%', 'oltre 50%'];
const illumiaOptions: IllumiaOption[] = ['Base', 'Touch', 'Baby', 'Ombre', 'Color'];
const treatmentOptions: TreatmentOption[] = [
  'Idratazione',
  'Ricostruzione',
  'Cute',
  'Lucentezza',
  'Altro'
];
const additionalServiceOptions: AdditionalServiceOption[] = [
  'Taglio',
  'Piega',
  'Acconciatura',
  'Altro'
];

interface ServiceFormProps {
  initialValues: ServiceFormValues;
  onSubmit: (values: ServiceFormValues) => Promise<void>;
  submitLabel: string;
}

export function ServiceForm({ initialValues, onSubmit, submitLabel }: ServiceFormProps) {
  const [values, setValues] = useState<ServiceFormValues>(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  const setField = <T extends keyof ServiceFormValues>(field: T, value: ServiceFormValues[T]) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const getErrorMessage = (submissionError: unknown) =>
    submissionError instanceof Error ? submissionError.message : 'Non siamo riusciti a salvare il servizio.';

  const toggleArrayValue = (
    field: 'treatments' | 'additionalServices',
    value: TreatmentOption | AdditionalServiceOption
  ) => {
    setValues((current) => {
      const hasValue = current[field].includes(value as never);
      return {
        ...current,
        [field]: hasValue
          ? current[field].filter((item) => item !== value)
          : [...current[field], value]
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!values.serviceDate) {
      setError('La data del servizio è obbligatoria.');
      return;
    }

    try {
      setError(null);
      setIsSubmitting(true);
      await onSubmit(values);
    } catch (submissionError) {
      setError(getErrorMessage(submissionError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <section className="form-section">
        <h3>Informazioni generali</h3>
        <div className="form-grid">
          <label>
            <span>Data del servizio *</span>
            <input
              type="date"
              value={values.serviceDate}
              onChange={(event) => setField('serviceDate', event.target.value)}
            />
          </label>
          <label>
            <span>Tipologia capello</span>
            <select
              value={values.hairThickness}
              onChange={(event) => setField('hairThickness', event.target.value as HairThickness)}
            >
              {thicknessOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Movimento capello</span>
            <select
              value={values.hairMovement}
              onChange={(event) => setField('hairMovement', event.target.value as HairMovement)}
            >
              {movementOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Capelli bianchi</span>
            <select
              value={values.whiteHairPercentage}
              onChange={(event) =>
                setField('whiteHairPercentage', event.target.value as WhiteHairPercentage)
              }
            >
              {whiteHairOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="form-section">
        <h3>Servizio colore</h3>
        <div className="form-grid">
          <label>
            <span>Colore base</span>
            <input
              value={values.baseColor}
              onChange={(event) => setField('baseColor', event.target.value)}
            />
          </label>
          <label>
            <span>Colore lunghezze</span>
            <input
              value={values.lengthsColor}
              onChange={(event) => setField('lengthsColor', event.target.value)}
            />
          </label>
          <label>
            <span>Tonalizzazione</span>
            <input value={values.toning} onChange={(event) => setField('toning', event.target.value)} />
          </label>
          <label>
            <span>I-LLUMIA</span>
            <select
              value={values.illumiaType}
              onChange={(event) => setField('illumiaType', event.target.value as IllumiaOption | '')}
            >
              <option value="">Nessuno</option>
              {illumiaOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="full-width">
            <span>Formula o tecnica</span>
            <textarea
              rows={3}
              value={values.formula}
              onChange={(event) => setField('formula', event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="form-section">
        <h3>Trattamenti</h3>
        <div className="chips-row">
          {treatmentOptions.map((option) => (
            <label key={option} className="chip-option">
              <input
                type="checkbox"
                checked={values.treatments.includes(option)}
                onChange={() => toggleArrayValue('treatments', option)}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
        <label>
          <span>Prodotto utilizzato</span>
          <input
            value={values.treatmentProduct}
            onChange={(event) => setField('treatmentProduct', event.target.value)}
          />
        </label>
      </section>

      <section className="form-section">
        <h3>Altri servizi</h3>
        <div className="chips-row">
          {additionalServiceOptions.map((option) => (
            <label key={option} className="chip-option">
              <input
                type="checkbox"
                checked={values.additionalServices.includes(option)}
                onChange={() => toggleArrayValue('additionalServices', option)}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="form-section">
        <h3>Note</h3>
        <label>
          <span>Note interne</span>
          <textarea rows={5} value={values.notes} onChange={(event) => setField('notes', event.target.value)} />
        </label>
      </section>

      {error ? <p className="form-error">{error}</p> : null}
      <button type="submit" className="primary-button" disabled={isSubmitting}>
        {isSubmitting ? 'Salvataggio...' : submitLabel}
      </button>
    </form>
  );
}
