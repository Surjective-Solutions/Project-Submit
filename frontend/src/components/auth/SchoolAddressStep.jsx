'use client';

import { DISTRICTS, GRADES, MEDIUMS, STREAMS } from '@/student-registration/constants';
import { examYearOptions, isAdvancedLevel } from '@/student-registration/utils';
import { PhoneField, SelectField, TextField } from './RegisterFields';
import ProfilePhotoField from './ProfilePhotoField';
import s from './studentRegister.module.css';

const EXAM_YEARS = examYearOptions();

// Step 2: where the student lives and studies. Only the postal code, NIC and photo are optional.
export default function SchoolAddressStep({ form, errors, sameWhatsapp, onSameWhatsapp, photo, onPhoto, onChange }) {
  return (
    <div className={s.sections}>
      <section className={s.section} aria-labelledby="sr-address-title">
        <h3 id="sr-address-title" className={s.sectionTitle}>
          Delivery details
        </h3>
        <p className={s.sectionNote}>Study packs and tutes are posted here. Only the postal code is optional.</p>
        <div className={s.grid}>
          <div className={s.span2}>
            <TextField name="address" label="Address" required autoComplete="street-address" maxLength={200} placeholder="12 Temple Road, Peradeniya" hint="House number, street and area" value={form.address} error={errors.address} onChange={onChange} />
          </div>
          <TextField name="city" label="City" required autoComplete="address-level2" maxLength={60} placeholder="Kandy" value={form.city} error={errors.city} onChange={onChange} />
          <TextField name="postalCode" label="Postal code (optional)" inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="20400" value={form.postalCode} error={errors.postalCode} onChange={onChange} />
          <SelectField name="district" label="District" required placeholder="Select district" options={DISTRICTS} value={form.district} error={errors.district} onChange={onChange} />
        </div>
      </section>

      <section className={s.section} aria-labelledby="sr-school-title">
        <h3 id="sr-school-title" className={s.sectionTitle}>
          School and exam
        </h3>
        <div className={s.grid}>
          <SelectField name="grade" label="Grade" required placeholder="Select grade" options={GRADES} value={form.grade} error={errors.grade} onChange={onChange} />
          {isAdvancedLevel(form.grade) ? (
            <SelectField name="stream" label="Subject stream" required placeholder="Select stream" options={STREAMS} value={form.stream} error={errors.stream} onChange={onChange} />
          ) : null}
          <SelectField name="medium" label="Medium" required placeholder="Select medium" options={MEDIUMS} value={form.medium} error={errors.medium} onChange={onChange} />
          <SelectField name="examYear" label="Exam year" required placeholder="Select exam year" options={EXAM_YEARS} value={form.examYear} error={errors.examYear} hint="The year you sit your exam" onChange={onChange} />
          <div className={s.span2}>
            <TextField name="school" label="School" required autoComplete="off" maxLength={100} placeholder="Mahamaya Girls' College, Kandy" value={form.school} error={errors.school} onChange={onChange} />
          </div>
        </div>
      </section>

      <section className={s.section} aria-labelledby="sr-more-title">
        <h3 id="sr-more-title" className={s.sectionTitle}>
          More about you
        </h3>
        <div className={s.grid}>
          <div className={s.span2}>
            <TextField name="email" label="Email" required type="email" inputMode="email" autoComplete="email" maxLength={100} placeholder="student@gmail.com" hint="We send a verification code here" value={form.email} error={errors.email} onChange={onChange} />
          </div>
          <TextField name="nic" label="NIC (optional)" autoComplete="off" maxLength={12} placeholder="200912345678" hint="New (12 digits) or old (9 digits + V)" value={form.nic} error={errors.nic} onChange={onChange} />
        </div>

        <label htmlFor="sr-sameWhatsapp" className={s.checkRow}>
          <input id="sr-sameWhatsapp" type="checkbox" checked={sameWhatsapp} onChange={(e) => onSameWhatsapp(e.target.checked)} />
          My WhatsApp number is the same as my contact number
        </label>
        {!sameWhatsapp ? (
          <div className={s.grid}>
            <PhoneField name="whatsappNumber" label="WhatsApp number" required value={form.whatsappNumber} error={errors.whatsappNumber} onChange={onChange} />
          </div>
        ) : null}

        <ProfilePhotoField photo={photo} onChange={onPhoto} error={errors.photo} />
      </section>
    </div>
  );
}
