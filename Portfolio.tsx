import CareerTimeline from './CareerTimeline';
import dashboard from './.snapshots/dashboard.json';
import type { DashboardSnapshot } from './data/snapshot';
import avatar from './public/avatar.jpg';
import mark from './static/favicon.svg';
import ProfileName from './ProfileName';

const cv: DashboardSnapshot = dashboard;
const date = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const format = (value: string) => date.format(new Date(value));
const categories = [...new Set(cv.skills.map(item => item.category))];

export default function Portfolio({ explore }: { explore: () => void }) {
  return (
    <>
      <article className="portrait">
        <div>
          <p className="profession">{cv.person.headline}</p>
          <h1><ProfileName /><span aria-hidden="true">.</span></h1>
          <p className="intro">I build data systems that help teams make better decisions for their customers and their business. I work with engineers and non-technical colleagues to make complex data easier to understand and use.</p>
          <button className="text-link" onClick={explore}>Explore the data <span aria-hidden="true">↗</span></button>
          <address>
            {cv.contact_methods.filter(m => m.kind === 'email').map(m =>
              <a key={m.kind} href={'mailto:' + m.value}>{m.value}</a>)}
            {cv.social_profiles.map(s =>
              <a key={s.platform} href={s.url} target="_blank" rel="noreferrer" aria-label={s.platform + ' (opens in a new tab)'}>
                {s.platform} <span aria-hidden="true">↗</span>
              </a>)}
          </address>
        </div>
        <div className="print">
          <img className="photo" src={avatar} width="1200" height="1600" alt={cv.person.name} />
          <img className="signature" src={mark} alt="" />
        </div>
      </article>

      <CareerTimeline />
      <section className="experience" aria-labelledby="experience-heading">
        <h2 id="experience-heading">Experience</h2>
        {cv.experience.map((role, i) => (
          <details key={role.title + role.start_date} id={'job-' + i} open={role.is_current}>
            <summary>
              <span>{format(role.start_date)} – {role.is_current ? 'Present' : format(role.end_date)}</span>
              <strong>{role.employer}</strong>
              <span>{role.title}</span>
            </summary>
            <div className="role-copy">
              <p>{role.summary}</p>
              <ul>{role.achievements.map(text => <li key={text}>{text}</li>)}</ul>
              <p className="role-tools">{role.skills_used.map(s => s.skill).join(' / ')}</p>
            </div>
          </details>
        ))}
      </section>
      <section className="record">
        <h2>Skills</h2>
        <dl>{categories.map(category => (
          <div key={category}><dt>{category}</dt><dd>{cv.skills.filter(s => s.category === category).map(s => s.skill).join(', ')}</dd></div>
        ))}</dl>
      </section>
      <section className="record">
        <h2>Education</h2>
        <dl>
          {cv.education.map(e => (
            <div key={e.institution + e.credential}><dt>{e.end_year}</dt>
              <dd>{e.credential} · {e.field_of_study}<br />{e.institution}</dd></div>
          ))}
          {cv.certifications.map(c => (
            <div key={c.name}><dt>{c.issue_year}</dt><dd>{c.name} · {c.issuer}</dd></div>
          ))}
        </dl>
      </section>
      <section className="record downloads">
        <h2>Download CV</h2>
        <div>
          <p>Both editions are generated from the data on this site.</p>
          <a className="text-link" href="/Andrew-Findlay-CV.pdf" download>Editorial PDF ↓</a>
          <a className="text-link" href="/Andrew-Findlay-CV-Plain.pdf" download>Plain PDF ↓</a>
        </div>
      </section>
      <footer>
        <h2>Get in touch</h2>
        <address>{cv.contact_methods.map(({kind, value}) => {
          const prefix = kind === 'phone' ? 'tel:' : kind === 'email' ? 'mailto:' : '';
          return <a key={kind} href={prefix + value}>{kind === 'website' ? 'Portfolio website' : value}</a>;
        })}</address>
      </footer>
    </>
  );
}
