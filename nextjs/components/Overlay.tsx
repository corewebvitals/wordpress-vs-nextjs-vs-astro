'use client';
// An overlay (off-canvas menu or mini-cart drawer): closed = inert + aria-hidden, open = "is-open". Focus goes to the
// close button on open and back where it was on close; Escape and the backdrop close it.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Icon } from './Icon';
import { setUi, useUi } from '@/lib/store';

type Props = { id: string; side: 'left' | 'right'; which: 'menu' | 'drawer'; title: string; closeLabel: string; children: React.ReactNode };

export function Overlay({ id, side, which, title, closeLabel, children }: Props) {
  const open = useUi()[which];
  const close = () => setUi({ [which]: false });
  const closeButton = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<Element | null>(null);
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    if (open) {
      lastFocus.current = document.activeElement;
      closeButton.current?.focus({ preventScroll: true });
    } else {
      (lastFocus.current as HTMLElement | null)?.focus?.({ preventScroll: true });
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  return (
    <div className={`overlay overlay--${side}${open ? ' is-open' : ''}`} id={id} aria-hidden={open ? 'false' : 'true'} inert={!open}>
      <div className="overlay__backdrop" data-overlay-close="" onClick={close}></div>
      <div className="overlay__panel" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}>
        <div className="fx sb overlay__head">
          <h2 id={`${id}-title`}>{title}</h2>
          <button className="icon-btn overlay__close" type="button" data-overlay-close="" onClick={close} ref={closeButton}>
            <Icon name="close" />
            <span className="sr">{closeLabel}</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
