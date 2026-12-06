'use client';
import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Field, clearWhenValid } from './Field';
import { validate } from '@/lib/store';

// Validates and shows a thank-you in place; it sends nothing (no mail server in this test).
export function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const thanks = useRef<HTMLDivElement>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(event.currentTarget);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    flushSync(() => setDone(true));
    thanks.current?.focus();
  }
  return (
    <>
      <form className="contact-form" data-contact-form="" noValidate hidden={done} onSubmit={submit} onChange={(e) => clearWhenValid(e, errors, setErrors)}>
        <div className="g form-grid">
          <Field id="contact-name" name="name" label="Name" autoComplete="name" error="Enter your name." message={errors['contact-name']} />
          <Field id="contact-email" name="email" label="Email address" type="email" autoComplete="email" error="Enter an email address, like you@example.com." message={errors['contact-email']} />
          <Field id="contact-subject" name="subject" label="Subject" required={false} full message={errors['contact-subject']} />
          <Field id="contact-message" name="message" label="Message" as="textarea" error="Write your question or message." full message={errors['contact-message']} />
        </div>
        <button className="btn btn--primary" type="submit">Send message</button>
      </form>
      <div className="note" data-form-done="" tabIndex={-1} hidden={!done} ref={thanks}>
        <h2>Thanks, we have your message</h2>
        <p>This is a demo shop, so nothing was sent. In a real shop we would answer within one working day.</p>
      </div>
    </>
  );
}
