import CareerTimeline from './CareerTimeline';
import dashboard from './.snapshots/dashboard.json';
import type { DashboardSnapshot } from './data/snapshot';
import avatar from './public/avatar.jpg';
import mark from './static/favicon.svg';
import ProfileName from './ProfileName';

const cv: DashboardSnapshot = dashboard;
const date = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const format = (value: string) => date.format(new Date(value));
const linkedIn = cv.social_profiles.find(profile => profile.platform === 'LinkedIn');
const categories = [...new Set(cv.skills.map(item => item.category))];

export default function Portfolio({ explore }: { explore: () => void }) {
  return (
    <>
      <article className="portrait">
        <div>
          <p className="profession">{cv.person.headline}</p>
          <h1><ProfileName /><span aria-hidden="true">.</span></h1>
          <p className="intro">I work with a mix of clients at Tasman. Recently I’ve been figuring out which ads led to a sale and getting fund data out of PDFs.</p>
          <p className="model-note">All the data that powers this site is modelled in local DuckDB dbt project. You can check out the data model here</p>
          <button className="text-link" onClick={explore}>Explore the data model <span aria-hidden="true">↗</span></button>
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
      <footer>
        <h2>Get in touch</h2>
        <address>
          {cv.contact_methods.filter(m => m.kind === 'email' || m.kind === 'phone').map(({ kind, value }) => (
            <a key={kind} href={(kind === 'phone' ? 'tel:' : 'mailto:') + value}>{value}</a>
          ))}
          {linkedIn && <a href={linkedIn.url}>LinkedIn <span aria-hidden="true">↗</span></a>}
        </address>
      </footer>
    </>
  );
}
