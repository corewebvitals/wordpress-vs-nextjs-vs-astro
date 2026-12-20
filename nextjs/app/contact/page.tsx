import { A } from '@/components/A';
import type { Metadata } from 'next';
import { Fragment } from 'react';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { ContactForm } from '@/components/ContactForm';
import { pages, site, url } from '@/lib/content';
import { Stylesheets } from '@/components/Stylesheets';
import { SHOP_CSS } from '@/lib/css-map';

export const revalidate = 3600;
const page = pages.find((p) => p.slug === 'contact')!;
export const metadata: Metadata = { title: page.title, description: page.description };

export default function Contact() {
  const s = site.store;
  return (
    <>
      <Stylesheets files={SHOP_CSS} />
      <div className="wrap">
        <Breadcrumbs items={[{ name: 'Home', href: url.home }, { name: page.title }]} />
        <header className="page-head g gs">
          <h1>{page.title}</h1>
        </header>
        <div className="split">
          <div>
            <div className="prose" dangerouslySetInnerHTML={{ __html: page.html }} />
            <ContactForm />
          </div>
          <aside className="store-info box pad" aria-label="Store details">
            <h2>{s.name}</h2>
            <address>
              {s.street}
              <br />
              {s.city}
              <br />
              {s.country}
            </address>
            <dl>
              {s.hours.map(([day, time]) => (
                <Fragment key={day}>
                  <dt>{day}</dt>
                  <dd>{time}</dd>
                </Fragment>
              ))}
            </dl>
            <p>
              Phone <A href={`tel:${s.phoneHref}`}>{s.phone}</A>
              <br />
              Email <A href={`mailto:${s.email}`}>{s.email}</A>
            </p>
          </aside>
        </div>
      </div>
    </>
  );
}
