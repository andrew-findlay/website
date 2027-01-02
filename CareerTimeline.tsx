import { useState, type CSSProperties } from 'react';

import dashboard from './.snapshots/dashboard.json';
import './timeline.css';

const monthFormatter = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function monthIndex(date: string) {
  const [year, month] = date.split('-').map(Number);
  return year * 12 + month - 1;
}

function formatMonth(month: number) {
  return monthFormatter.format(new Date(Date.UTC(Math.floor(month / 12), month % 12)));
}

// The source records calendar months inclusively, so a bar ends at the
// boundary after its last recorded month.
const roles = dashboard.experience.map((role) => {
  const start = monthIndex(role.start_date);
  const end = role.is_current ? start + role.tenure_months : monthIndex(role.end_date) + 1;
  return { ...role, start, end };
});

const firstYear = Math.floor(Math.min(...roles.map((role) => role.start)) / 12);
const axisStart = firstYear * 12;
const axisEnd = Math.max(...roles.map((role) => role.end));

function position(month: number) {
  return ((month - axisStart) / (axisEnd - axisStart)) * 100;
}

const ticks = [{ label: String(firstYear), position: 0 }];
for (let year = firstYear + 4; position(year * 12) <= 80; year += 4) {
  ticks.push({ label: String(year), position: position(year * 12) });
}
ticks.push({
  label: roles.some((role) => role.is_current && role.end === axisEnd) ? 'Present' : formatMonth(axisEnd - 1),
  position: 100,
});

const recordedSkills = new Set(roles.flatMap((role) => role.skills_used.map(({ skill }) => skill)));
const filters = ['SQL', 'Python', 'dbt Core', 'Looker', 'Snowflake'].filter((skill) => recordedSkills.has(skill));

function openRole(index: number) {
  const details = document.getElementById(`job-${index}`);
  if (!(details instanceof HTMLDetailsElement)) return;

  details.open = true;
  details.scrollIntoView?.({ block: 'start' });
  details.querySelector('summary')?.focus({ preventScroll: true });
}

export default function CareerTimeline() {
  const [skill, setSkill] = useState<string | null>(filters.find((name) => name === 'dbt Core') ?? null);
  const matches = roles.map((role) => role.skills_used.some((item) => item.skill === skill));
  const matchCount = matches.filter(Boolean).length;

  if (!roles.length) return null;

  return (
    <section className="career-timeline" aria-labelledby="career-timeline-heading">
      <h2 id="career-timeline-heading">Career paths</h2>
      {filters.length > 0 && (
        <div className="career-timeline__filters" role="group" aria-labelledby="career-timeline-filter-label">
          <span id="career-timeline-filter-label">Where I’ve used</span>
          {filters.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={skill === name}
              onClick={() => setSkill(skill === name ? null : name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <div className="career-timeline__axis" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick.position} style={{ left: `${tick.position}%` }}>{tick.label}</span>
        ))}
      </div>
      <ul className="career-timeline__roles">
        {roles.map((role, index) => {
          const dates = `${formatMonth(role.start)} – ${role.is_current ? 'Present' : formatMonth(role.end - 1)}`;

          return (
            <li key={`${role.employer}-${role.title}-${role.start_date}`}>
              <button
                type="button"
                className="career-timeline__role"
                data-matches={skill ? matches[index] : undefined}
                aria-controls={`job-${index}`}
                onClick={() => openRole(index)}
              >
                <span className="career-timeline__role-label">
                  <strong>{role.employer}</strong>
                  <span>{role.title}</span>
                  <span className="career-timeline__dates">{dates}</span>
                </span>
                {skill && (
                  <span className="career-timeline__sr-only">
                    {matches[index] ? `Used ${skill}` : `No recorded use of ${skill}`}
                  </span>
                )}
                <span className="career-timeline__plot" aria-hidden="true">
                  {ticks.map((tick) => (
                    <span
                      key={tick.position}
                      className="career-timeline__gridline"
                      style={{ left: `${tick.position}%` }}
                    />
                  ))}
                  <span
                    className="career-timeline__bar"
                    style={{
                      '--bar-start': `${position(role.start)}%`,
                      '--bar-width': `${position(role.end) - position(role.start)}%`,
                    } as CSSProperties}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {filters.length > 0 && (
        <p className="career-timeline__status" role="status">
          {skill ? `${skill} in ${matchCount} of ${roles.length} roles` : `All ${roles.length} roles`}
        </p>
      )}
    </section>
  );
}
