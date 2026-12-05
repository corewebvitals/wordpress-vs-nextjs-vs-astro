'use client';
import { useState } from 'react';

export function MenuToggle() {
  const [open, setOpen] = useState(false);
  return (
    <button
      className="menu-toggle"
      type="button"
      aria-expanded={open}
      aria-controls="site-nav"
      onClick={() => {
        setOpen(!open);
        document.body.classList.toggle('nav-open', !open);
      }}
    >
      Menu
    </button>
  );
}
