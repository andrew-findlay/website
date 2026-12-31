import { describe, expect, it } from 'vitest';
import dashboard from '../../.snapshots/dashboard.json';
import index from '../../.snapshots/index.json';
import profile from '../../.snapshots/mart__profile.json';
import timeline from '../../.snapshots/mart__timeline.json';
import { descriptions } from '../../data/descriptions';

describe('published snapshots', () => {
  it('documents each relation in the index exactly once', () => {
    expect(index.map(({ name }) => name).sort()).toEqual(Object.keys(descriptions).sort());
  });

  it('keeps the dashboard and profile sample consistent', () => {
    expect(profile.rows[0]).toMatchObject({
      full_name: dashboard.person.name,
      headline: dashboard.person.headline,
      summary: dashboard.person.summary,
      location: dashboard.person.location,
      contact_methods: dashboard.contact_methods,
      social_profiles: dashboard.social_profiles,
    });
  });

  it('shows the current role with the same tenure and skills in both views', () => {
    const roles = dashboard.experience.filter(role => role.is_current);
    expect(roles).toHaveLength(1);
    const current = roles[0];
    expect(timeline.rows.find(role => role.is_current)).toMatchObject({
      title: current.title,
      employer: current.employer,
      tenure_months: current.tenure_months,
      skills_used: current.skills_used,
    });
  });
});
