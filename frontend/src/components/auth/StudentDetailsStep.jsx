'use client';

import { todayIso } from '@/student-registration/utils';
import { GENDERS } from '@/student-registration/constants';
import { ChoiceField, PhoneField, TextField } from './RegisterFields';

// Step 1: the student and the guardian.
export default function StudentDetailsStep({ form, errors, onChange }) {
  return (
    <div className="space-y-6">
      <section className="space-y-4" aria-labelledby="sr-about-title">
        <h2 id="sr-about-title" className="text-sm font-semibold text-gray-900">
          About you
        </h2>
        <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
          <TextField name="firstName" label="First name" required autoComplete="given-name" maxLength={60} placeholder="Thisun" value={form.firstName} error={errors.firstName} onChange={onChange} />
          <TextField name="lastName" label="Last name" required autoComplete="family-name" maxLength={60} placeholder="Jayasinghe" value={form.lastName} error={errors.lastName} onChange={onChange} />
          <PhoneField name="contactNumber" label="Contact number" required value={form.contactNumber} error={errors.contactNumber} hint="You can sign in with this number" onChange={onChange} />
          <TextField name="dateOfBirth" label="Date of birth" required type="date" max={todayIso()} value={form.dateOfBirth} error={errors.dateOfBirth} onChange={onChange} />
          <ChoiceField name="gender" label="Gender" required value={form.gender} error={errors.gender} choices={GENDERS} onChange={onChange} />
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="sr-guardian-title">
        <h2 id="sr-guardian-title" className="text-sm font-semibold text-gray-900">
          Parent / guardian
        </h2>
        <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
          <TextField name="guardianName" label="Guardian name" required autoComplete="off" maxLength={80} placeholder="Sunil Dissanayake" value={form.guardianName} error={errors.guardianName} onChange={onChange} />
          <PhoneField name="guardianContact" label="Guardian contact number" required value={form.guardianContact} error={errors.guardianContact} onChange={onChange} />
        </div>
      </section>
    </div>
  );
}
