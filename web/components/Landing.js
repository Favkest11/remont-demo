import { site } from '../config/site';
import Compare from './Compare';

export default function Landing({ t }) {
  return (
    <>
      <p className="demo-notice">{t.demoNotice}</p>

      <header className="header wrap">
        <a className="logo" href="#top">{site.name}</a>
        <nav>
          <a href="#services">{t.nav.services}</a>
        </nav>
        <a className="header-phone" href={`tel:${site.phone.replace(/\s/g, '')}`}>{site.phone}</a>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-text wrap">
            <h1>{t.hero.title}</h1>
            <div>
              <p>{t.hero.text}</p>
            </div>
          </div>
          <Compare className="compare-hero" before={site.heroBefore} after={site.heroAfter} t={t.compare} start={27} eager />
        </section>

        <section className="section wrap split" id="services">
          <h2>{t.services.title}</h2>
          <dl className="services">
            {t.services.items.map((item) => (
              <div key={item.id}>
                <dt>{item.name}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="footer wrap">
        <span>{site.name}</span>
        <span>{t.footer.demo}</span>
      </footer>
    </>
  );
}
