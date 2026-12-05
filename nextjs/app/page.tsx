import Image from 'next/image';
import Link from 'next/link';
import { Card } from '@/components/Card';
import { Signup } from '@/components/Signup';
import { articles, FEATURE_SIZES, imageSrc, site } from '@/lib/content';

export const revalidate = 3600; // ISR: prerendered at build, regenerated at most once an hour

export default function Home() {
  const [feature, ...rest] = articles.slice(0, 7);
  return (
    <>
      <section className="intro wrap">
        <h1>{site.tagline}</h1>
        <p>{site.intro}</p>
      </section>

      <section className="feature wrap" aria-label="Latest article">
        <Link href={`/${feature.slug}/`}>
          <Image
            src={imageSrc(feature)}
            alt={feature.image.alt}
            width={feature.image.width}
            height={feature.image.height}
            sizes={FEATURE_SIZES}
            loading="eager"
            fetchPriority="high"
          />
          <div className="feature-text">
            <p className="eyebrow">{feature.category}</p>
            <h2>{feature.title}</h2>
            <p className="lead">{feature.excerpt}</p>
            <p className="meta">
              By {feature.author} · <time dateTime={feature.date}>{feature.dateDisplay}</time> · {feature.readingTime} min read
            </p>
          </div>
        </Link>
      </section>

      <section className="wrap">
        <div className="section-head">
          <h2>Latest articles</h2>
          <Link href="/articles/">All articles</Link>
        </div>
        <ul className="cards">
          {rest.map((a) => (
            <Card key={a.slug} article={a} />
          ))}
        </ul>
      </section>

      <section className="faq wrap">
        <h2>Questions walkers ask</h2>
        {site.faq.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </section>

      <section className="wrap">
        <div className="signup">
          <h2>One walk-worthy email a month</h2>
          <p>New articles and a short note from the trail. No spam, unsubscribe any time.</p>
          <Signup />
        </div>
      </section>
    </>
  );
}
