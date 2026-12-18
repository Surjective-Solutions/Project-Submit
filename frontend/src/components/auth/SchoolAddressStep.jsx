'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { DISTRICTS, GRADES, MEDIUMS, STREAMS } from '@/student-registration/constants';
import { examYearOptions, isAdvancedLevel } from '@/student-registration/utils';
import { PhoneField, SelectField, TextField } from './RegisterFields';
import ProfilePhotoField from './ProfilePhotoField';

const EXAM_YEARS = examYearOptions();

// Step 2: where the student lives and studies. Only the postal code, NIC and photo are optional.
export default function SchoolAddressStep({ form, errors, sameWhatsapp, onSameWhatsapp, photo, onPhoto, onChange }) {
  return (
    <div className="space-y-6">
      <section className="space-y-4" aria-labelledby="sr-address-title">
        <div>
          <h2 id="sr-address-title" className="text-sm font-semibold text-gray-900">
            Delivery details
          </h2>
          <p className="text-xs text-muted-foreground">Study packs and tutes are posted here. Only the postal code is optional.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
          <div className="@md:col-span-2">
            <TextField name="address" label="Address" required autoComplete="street-address" maxLength={200} placeholder="12 Temple Road, Peradeniya" hint="House number, street and area" value={form.address} error={errors.address} onChange={onChange} />
          </div>
          <TextField name="city" label="City" required autoComplete="address-level2" maxLength={60} placeholder="Kandy" value={form.city} error={errors.city} onChange={onChange} />
          <TextField name="postalCode" label="Postal code (optional)" inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="20400" value={form.postalCode} error={errors.postalCode} onChange={onChange} />
          <SelectField name="district" label="District" required placeholder="Select district" options={DISTRICTS} value={form.district} error={errors.district} onChange={onChange} />
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="sr-school-title">
        <h2 id="sr-school-title" className="text-sm font-semibold text-gray-900">
          School and exam
        </h2>
        <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
          <SelectField name="grade" label="Grade" required placeholder="Select grade" options={GRADES} value={form.grade} error={errors.grade} onChange={onChange} />
          {isAdvancedLevel(form.grade) ? (
            <SelectField name="stream" label="Subject stream" required placeholder="Select stream" options={STREAMS} value={form.stream} error={errors.stream} onChange={onChange} />
          ) : null}
          <SelectField name="medium" label="Medium" required placeholder="Select medium" options={MEDIUMS} value={form.medium} error={errors.medium} onChange={onChange} />
          <SelectField name="examYear" label="Exam year" required placeholder="Select exam year" options={EXAM_YEARS} value={form.examYear} error={errors.examYear} hint="The year you sit your exam" onChange={onChange} />
          <div className="@md:col-span-2">
            <TextField name="school" label="School" required autoComplete="off" maxLength={100} placeholder="Visakha Vidyalaya, Colombo 5" value={form.school} error={errors.school} onChange={onChange} />
          </div>
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="sr-more-title">
        <h2 id="sr-more-title" className="text-sm font-semibold text-gray-900">
          More about you
        </h2>
        <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
          <div className="@md:col-span-2">
            <TextField name="email" label="Email" required type="email" inputMode="email" autoComplete="email" maxLength={100} placeholder="student@gmail.com" hint="We send a verification code here" value={form.email} error={errors.email} onChange={onChange} />
          </div>
          <TextField name="nic" label="NIC (optional)" autoComplete="off" maxLength={12} placeholder="200912345678" hint="New (12 digits) or old (9 digits + V)" value={form.nic} error={errors.nic} onChange={onChange} />
        </div>

        <div className="flex items-start gap-2.5">
          <Checkbox id="sr-sameWhatsapp" checked={sameWhatsapp} onCheckedChange={(checked) => onSameWhatsapp(checked === true)} className="mt-0.5" />
          <Label htmlFor="sr-sameWhatsapp" className="cursor-pointer text-sm font-normal leading-relaxed text-gray-700">
            My WhatsApp number is the same as my contact number
          </Label>
        </div>
        {!sameWhatsapp ? (
          <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
            <PhoneField name="whatsappNumber" label="WhatsApp number" required value={form.whatsappNumber} error={errors.whatsappNumber} onChange={onChange} />
          </div>
        ) : null}

        <ProfilePhotoField photo={photo} onChange={onPhoto} error={errors.photo} />
      </section>
    </div>
  );
}
