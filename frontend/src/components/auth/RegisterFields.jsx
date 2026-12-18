'use client';

import auth from './studentLogin.module.css';
import s from './studentRegister.module.css';

// Small building blocks of the student sign-up form. Every field's input has the id `sr-<name>`, so the form can
// move focus to the first field with a problem. They are styled like the sign-in form (studentLogin.module.css).

export const fieldId = (name) => `sr-${name}`;

// What a field's input points to, so a screen reader reads the hint and the error with it.
export function describedBy(name, { error, hint }) {
  if (error) return `${fieldId(name)}-error`;
  return hint ? `${fieldId(name)}-hint` : undefined;
}

export const inputClass = (error, extra = '') => `${s.input} ${extra} ${error ? s.inputError : ''}`;

export function Required() {
  return (
    <span className={s.req} aria-hidden="true">
      *
    </span>
  );
}

export function Field({ name, label, required, error, hint, children }) {
  return (
    <div className={s.field}>
      <label htmlFor={fieldId(name)} className={`${auth.label} ${error ? s.labelError : ''}`}>
        {label}
        {required ? <Required /> : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${fieldId(name)}-hint`} className={s.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId(name)}-error`} className={s.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({ name, label, required, error, hint, value, onChange, ...input }) {
  return (
    <Field name={name} label={label} required={required} error={error} hint={hint}>
      <input
        id={fieldId(name)}
        name={name}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        aria-invalid={!!error}
        aria-describedby={describedBy(name, { error, hint })}
        className={inputClass(error)}
        {...input}
      />
    </Field>
  );
}

// A Sri Lankan mobile number: "+94" is fixed in front and the student types the rest.
export function PhoneField({ name, label, required, error, hint, value, onChange }) {
  return (
    <Field name={name} label={label} required={required} error={error} hint={hint}>
      <div className={s.phone}>
        <span className={s.prefix} aria-hidden="true">
          +94
        </span>
        <input
          id={fieldId(name)}
          name={name}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          placeholder="77 123 4567"
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          aria-invalid={!!error}
          aria-describedby={describedBy(name, { error, hint })}
          className={inputClass(error)}
        />
      </div>
    </Field>
  );
}

// A drop-down. It is the browser's own list, which is easiest to use on a phone.
export function SelectField({ name, label, required, error, hint, value, onChange, options, placeholder, disabled }) {
  return (
    <Field name={name} label={label} required={required} error={error} hint={hint}>
      <select
        id={fieldId(name)}
        name={name}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(name, e.target.value)}
        aria-invalid={!!error}
        aria-describedby={describedBy(name, { error, hint })}
        className={inputClass(error, `${s.select} ${value ? '' : s.selectEmpty}`)}
      >
        <option value="" disabled hidden>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

// Two choices as radio buttons (gender).
export function ChoiceField({ name, label, required, error, value, onChange, choices }) {
  return (
    <div className={s.field}>
      <span id={`${fieldId(name)}-label`} className={`${auth.label} ${error ? s.labelError : ''}`}>
        {label}
        {required ? <Required /> : null}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={`${fieldId(name)}-label`}
        aria-invalid={!!error}
        className={`${s.choices} ${error ? s.choicesError : ''}`}
      >
        {choices.map((choice, index) => (
          <label key={choice} className={`${s.choice} ${value === choice ? s.choiceOn : ''}`}>
            <input
              id={index === 0 ? fieldId(name) : undefined}
              type="radio"
              name={name}
              value={choice}
              checked={value === choice}
              onChange={() => onChange(name, choice)}
              className={s.visuallyHidden}
            />
            {choice}
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${fieldId(name)}-error`} className={s.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
