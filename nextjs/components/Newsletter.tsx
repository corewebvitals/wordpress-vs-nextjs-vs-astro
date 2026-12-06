'use client';
import { useState, type FormEvent } from 'react';

export function Newsletter({ id }: { id: string }) {
  const [message, setMessage] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!(form.elements.namedItem('email') as HTMLInputElement).checkValidity()) {
      setMessage('That does not look like an email address.');
      return;
    }
    setMessage('Thanks! This is a demo, so nothing was sent.');
    form.reset();
  }
  return (
    <form className="fx wr newsletter-form" data-newsletter-form="" noValidate onSubmit={submit}>
      <label className="sr" htmlFor={id}>Email address</label>
      <input className="input" type="email" id={id} name="email" placeholder="you@example.com" autoComplete="email" required />
      <button className="btn" type="submit">Subscribe</button>
      <p className="form-msg" role="status" aria-live="polite">{message}</p>
    </form>
  );
}
