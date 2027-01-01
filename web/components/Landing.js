import { site } from '../config/site';

export default function Landing({ t }) {
  return (
    <>
      <p className="demo-notice">{t.demoNotice}</p>

      <header className="header wrap">
        <a className="logo" href="#top">{site.name}</a>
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
        </section>
      </main>

      <footer className="footer wrap">
        <span>{site.name}</span>
        <span>{t.footer.demo}</span>
      </footer>
    </>
  );
}
