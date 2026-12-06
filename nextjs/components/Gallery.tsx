'use client';
import { useState } from 'react';

// The product gallery: the server renders every slide and thumbnail (next/image); this only switches which slide is
// shown. Every slide has the same square box, so switching moves nothing.
export function Gallery({ slides, thumbs, children }: { slides: React.ReactNode[]; thumbs: React.ReactNode[]; children: React.ReactNode }) {
  const [current, setCurrent] = useState(0);
  return (
    <div className="product__gallery" data-gallery="">
      <div className="gallery__main box ar1">
        {slides.map((slide, i) => (
          <div className="gallery__slide" data-slide={i} hidden={i !== current} key={i}>
            {slide}
          </div>
        ))}
      </div>
      {thumbs.length > 1 && (
        <ul className="fx gallery__thumbs">
          {thumbs.map((thumb, i) => (
            <li key={i}>
              <button
                className="gallery__thumb r"
                type="button"
                data-thumb={i}
                aria-current={i === current ? 'true' : 'false'}
                aria-label={`Show photo ${i + 1} of ${thumbs.length}`}
                onClick={() => setCurrent(i)}
              >
                {thumb}
              </button>
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}
