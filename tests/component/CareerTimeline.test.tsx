import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import CareerTimeline from '../../CareerTimeline';
import dashboard from '../../.snapshots/dashboard.json';

function renderTimeline() {
  return render(
    <>
      <CareerTimeline />
      {dashboard.experience.map((role, index) => (
        <details id={`job-${index}`} key={`${role.employer}-${role.title}`}>
          <summary>{role.title}</summary>
          <p>{role.summary}</p>
        </details>
      ))}
    </>,
  );
}

describe('CareerTimeline', () => {
  it('charts the recorded month ranges in dashboard order', () => {
    renderTimeline();
    const timeline = screen.getByRole('region', { name: 'Career paths' });
    const roles = within(timeline).getByRole('list');

    expect(within(roles).getAllByRole('button')).toHaveLength(dashboard.experience.length);
    const current = within(roles).getByRole('button', { name: /Tasman Analytics.*Jul 2025 – Present/ });
    const earliest = within(roles).getByRole('button', {
      name: /Start Up Loans.*Performance Analyst.*Aug 2014 – Sept? 2017/,
    });
    expect(earliest).toHaveAttribute('aria-controls', 'job-5');

    const currentBar = current.querySelector<HTMLElement>('.career-timeline__bar')!;
    const earliestBar = earliest.querySelector<HTMLElement>('.career-timeline__bar')!;
    const timelineMonths = 138 + dashboard.experience[0].tenure_months;
    expect(parseFloat(currentBar.style.getPropertyValue('--bar-width')))
      .toBeCloseTo(100 * dashboard.experience[0].tenure_months / timelineMonths);
    expect(parseFloat(earliestBar.style.getPropertyValue('--bar-start'))).toBeCloseTo(100 * 7 / timelineMonths);
    expect(parseFloat(earliestBar.style.getPropertyValue('--bar-width'))).toBeCloseTo(100 * 38 / timelineMonths);
  });

  it('highlights roles with a recorded skill while keeping the full timeline available', () => {
    renderTimeline();
    const filters = screen.getByRole('group', { name: 'Where I’ve used' });
    const snowflake = within(filters).getByRole('button', { name: 'Snowflake' });

    expect(within(filters).getByRole('button', { name: 'dbt Core' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(snowflake);

    expect(snowflake).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Snowflake in 2 of 6 roles');
    expect(screen.getByRole('button', { name: /Tasman Analytics.*Used Snowflake/ })).toHaveAttribute('data-matches', 'true');
    expect(screen.getByRole('button', { name: /Performance Analyst.*No recorded use of Snowflake/ })).toHaveAttribute('data-matches', 'false');

    fireEvent.click(snowflake);

    expect(snowflake).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toHaveTextContent('All 6 roles');
  });

  it('opens, scrolls to, and focuses the corresponding experience detail', () => {
    renderTimeline();
    const detail = document.getElementById('job-1') as HTMLDetailsElement;
    const scrollIntoView = vi.fn();
    detail.scrollIntoView = scrollIntoView;

    fireEvent.click(screen.getByRole('button', { name: /The Orchard.*Analytics Engineer/ }));

    expect(detail.open).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    expect(detail.querySelector('summary')).toHaveFocus();
  });
});
