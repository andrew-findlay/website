import ProfileName from './ProfileName';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import relations from './.snapshots/index.json';
import './overview.css';

const names = new Map([
  ['mart__profile', 'Profile'],
  ['mart__timeline', 'Experience'],
  ['mart__skills', 'Skills'],
  ['mart__education', 'Education'],
  ['certification', 'Certifications'],
  ['mart__projects', 'Projects'],
]);
const order = [...names.keys()];
const rank = (key: string) => names.has(key) ? order.indexOf(key) : order.length;
const inputs = [...(relations.find(({ name }) => name === 'mart__cv')?.parents ?? [])]
  .sort((a, b) => rank(a) - rank(b));

interface Props {
  open: (relation: string | null) => void;
}

export default function CvOverview({ open }: Props) {
  return (
    <section className="cv-overview" aria-labelledby="cv-heading">
      <div className="cv-intro">
        <h1 tabIndex={-1} id="cv-heading"><ProfileName /></h1>
        <p>I spend my working day organising other people’s data. So naturally, I put my CV in a database.</p>
        <button id="cv-browse" onClick={() => open(null)}>Browse all {relations.length} tables and models <span aria-hidden="true">↗</span></button>
      </div>
      <div>
        <div className="cv-map" role="group" aria-label="Inputs to the CV model">
          <div>
            {inputs.map((name, index) => {
              const dy = (inputs.length - 1) / 2 - index;
              return (
                <button key={name} id={'cv-' + name} onClick={() => open(name)}>
                  <span>{names.get(name) ?? name.replace(/^.*__/, '').replaceAll('_', ' ')}</span>
                  <svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
                    <path d={`M0 .5 C52 .5 48 ${dy + .5} 100 ${dy + .5}`} />
                  </svg>
                </button>
              );
            })}
          </div>
          <button className="cv-output" id="cv-mart__cv" onClick={() => open('mart__cv')}>My CV</button>
        </div>
        <p className="cv-hint">Choose a branch to preview its rows. Open <strong>My CV</strong> to see the SQL that brings them together.</p>
      </div>
    </section>
  );
}
