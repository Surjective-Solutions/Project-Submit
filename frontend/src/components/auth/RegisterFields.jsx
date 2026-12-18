'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Small building blocks of the student sign-up form. Every field's input has the id `sr-<name>`, so the form can
// move focus to the first field with a problem.

export const fieldId = (name) => `sr-${name}`;

// What a field's input points to, so a screen reader reads the hint and the error with it.
export function describedBy(name, { error, hint }) {
  if (error) return `${fieldId(name)}-error`;
  return hint ? `${fieldId(name)}-hint` : undefined;
}

export function Field({ name, label, required, error, hint, children }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={fieldId(name)} className={error ? 'text-destructive' : ''}>
        {label}
        {required ? (
          <span className="ml-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {hint && !error ? (
        <p id={`${fieldId(name)}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${fieldId(name)}-error`} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({ name, label, required, error, hint, value, onChange, ...input }) {
  return (
    <Field name={name} label={label} required={required} error={error} hint={hint}>
      <Input
        id={fieldId(name)}
        name={name}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        aria-invalid={!!error}
        aria-describedby={describedBy(name, { error, hint })}
        {...input}
      />
    </Field>
  );
}

// A Sri Lankan mobile number: "+94" is fixed in front and the student types the rest.
export function PhoneField({ name, label, required, error, hint, value, onChange }) {
  return (
    <Field name={name} label={label} required={required} error={error} hint={hint}>
      <div className="flex">
        <span className="inline-flex select-none items-center rounded-l-lg border border-r-0 border-input bg-muted px-3 text-sm text-muted-foreground">
          +94
        </span>
        <Input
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
          className="rounded-l-none"
        />
      </div>
    </Field>
  );
}

export function SelectField({ name, label, required, error, hint, value, onChange, options, placeholder, disabled }) {
  return (
    <Field name={name} label={label} required={required} error={error} hint={hint}>
      <Select value={value} onValueChange={(next) => onChange(name, next)} disabled={disabled}>
        <SelectTrigger
          id={fieldId(name)}
          className="w-full"
          aria-invalid={!!error}
          aria-describedby={describedBy(name, { error, hint })}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

// Two choices as radio buttons (gender).
export function ChoiceField({ name, label, required, error, value, onChange, choices }) {
  return (
    <div className="space-y-1.5">
      <span id={`${fieldId(name)}-label`} className={`text-sm font-medium ${error ? 'text-destructive' : ''}`}>
        {label}
        {required ? (
          <span className="ml-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      <div role="radiogroup" aria-labelledby={`${fieldId(name)}-label`} aria-invalid={!!error} className="flex gap-2">
        {choices.map((choice, index) => (
          <label
            key={choice}
            className={`flex h-8 flex-1 cursor-pointer items-center justify-center rounded-lg border text-sm transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 ${
              value === choice ? 'border-[#0f172a] bg-[#0f172a] text-white' : 'border-input hover:bg-muted'
            }`}
          >
            <input
              id={index === 0 ? fieldId(name) : undefined}
              type="radio"
              name={name}
              value={choice}
              checked={value === choice}
              onChange={() => onChange(name, choice)}
              className="sr-only"
            />
            {choice}
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${fieldId(name)}-error`} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
