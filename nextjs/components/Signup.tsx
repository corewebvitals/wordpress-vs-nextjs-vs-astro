'use client';
import { useState, type FormEvent } from 'react';

export function Signup() {
  const [message, setMessage] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = form.elements.namedItem('email') as HTMLInputElement;
    if (!email.checkValidity()) {
      setMessage('That does not look like an email address.');
      return;
    }
    setMessage('Thanks! This is a demo, so nothing was sent.');
    form.reset();
    // The bookkeeping waits until after the paint.
    setTimeout(() => localStorage.setItem('fieldnote-signup', new Date().toISOString()), 0);
  }

  return (
    <form noValidate onSubmit={submit}>
      <label className="visually-hidden" htmlFor="email">
        Email address
      </label>
      <input type="email" id="email" name="email" placeholder="you@example.com" autoComplete="email" required />
      <button type="submit">Subscribe</button>
      <p className="signup-msg" role="status" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
