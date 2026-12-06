'use client';
// One form field: label, control, and a reserved line for its error (no shift when an error appears).
// Rendered inside the client forms; `error` undefined = not validated yet (no aria-invalid, like the server HTML).
type Props = {
  id: string; label: string; name?: string; type?: string; as?: 'input' | 'textarea' | 'select';
  autoComplete?: string; required?: boolean; full?: boolean; error?: string; options?: string[]; value?: string;
  message?: string; // the current error text ('' = valid)
};

export function Field({ id, label, name = id, type = 'text', as = 'input', autoComplete, required = true, full = false, error, options = [], value, message }: Props) {
  const common = {
    id,
    name,
    required,
    autoComplete,
    'aria-describedby': `${id}-error`,
    'data-error': error,
    'aria-invalid': message === undefined ? undefined : message ? ('true' as const) : ('false' as const),
  };
  return (
    <div className={`field g${full ? ' field--full' : ''}`}>
      <label htmlFor={id}>
        {label}
        {!required && ' (optional)'}
      </label>
      {as === 'textarea' ? (
        <textarea className="textarea" {...common} />
      ) : as === 'select' ? (
        <select className="select" {...common} defaultValue={value}>
          {options.map((o) => (
            <option value={o} key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input className="input" type={type} {...common} />
      )}
      <p className="field__error" id={`${id}-error`}>{message}</p>
    </div>
  );
}

// Clears a field's error as soon as it is valid again (the "change" handler of shared/site.js).
export function clearWhenValid(event: React.ChangeEvent<HTMLFormElement> | React.FormEvent<HTMLFormElement>, errors: Record<string, string>, set: (e: Record<string, string>) => void) {
  const el = event.target as HTMLInputElement;
  if (el.id && errors[el.id] && el.checkValidity()) set({ ...errors, [el.id]: '' });
}
