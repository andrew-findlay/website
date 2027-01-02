import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { axe } from 'jest-axe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import person from '../../.snapshots/person.json';
import React from 'react';
import dashboard from '../../.snapshots/dashboard.json';

import App from '../../App';

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the snapshot-backed dashboard and primary navigation', async () => {
    render(<App />);

    expect(screen.getByRole('button', { name: /^Home$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Data Explorer/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'PDF CV' })).toBeInTheDocument();

    expect(await screen.findByRole('heading', { name: /^Experience$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: dashboard.person.name })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: dashboard.person.name }).closest('article')).toHaveTextContent(dashboard.person.headline);
    expect(screen.getByText(dashboard.experience[0].employer, { selector: 'summary strong' })).toBeInTheDocument();
    expect(screen.getByText(dashboard.skills[0].category)).toBeInTheDocument();
  });

  it('renders contact and social links from the dashboard snapshot', async () => {
    render(<App />);

    const email = dashboard.contact_methods.find((method) => method.kind === 'email');
    const social = dashboard.social_profiles[0];
    expect(email).toBeDefined();
    expect(social).toBeDefined();
    expect(screen.getAllByRole('link', { name: email!.value })[0])
      .toHaveAttribute('href', `mailto:${email!.value}`);
    expect(screen.getByRole('link', { name: social!.platform + ' (opens in a new tab)' }))
      .toHaveAttribute('href', social!.url);
  });

  it('loads explorer entries from fetched assets and shows Code and Preview', async () => {
    const request = vi.fn(async () => Response.json(person));
    vi.stubGlobal('fetch', request);
    render(<App />);
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Data Explorer/i }));

    expect(request).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Browse all 30/ }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /stg__profile\.sql/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Code' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preview' })).toBeInTheDocument();
    expect(await screen.findByLabelText('Definition')).toHaveTextContent('CREATE TABLE person');
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.getByRole('table')).toHaveTextContent(dashboard.person.name);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('restores the Explorer search, selection and Preview when returning from another view', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(person)));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Data Explorer' }));
    fireEvent.click(screen.getByRole('button', { name: /Browse all 30/ }));
    const searchName = 'Search tables and models';
    fireEvent.change(screen.getByRole('searchbox', { name: searchName }), { target: { value: 'stg__profile' } });
    fireEvent.click(screen.getByRole('button', { name: 'stg__profile.sql' }));
    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    await screen.findByRole('table');

    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.queryByRole('searchbox', { name: searchName })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Data Explorer' }));

    expect(screen.getByRole('searchbox', { name: searchName })).toHaveValue('stg__profile');
    expect(screen.getByRole('button', { name: 'stg__profile.sql' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Preview' })).toHaveAttribute('aria-pressed', 'true');
    await screen.findByRole('table');

    fireEvent.click(screen.getByRole('button', { name: 'stg__profile.sql' }));
    expect(screen.getByRole('button', { name: 'Code' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Definition')).toBeInTheDocument();
  });

  it('checks accessibility in the full model browser', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(person)));
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Data Explorer' }));
    fireEvent.click(screen.getByRole('button', { name: /Browse all 30/ }));
    await screen.findByLabelText('Definition');
    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it.each(['Home', 'Data Explorer'])('checks accessibility on %s', async (view) => {
    const { container } = render(<App />);
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(person)));
    fireEvent.click(screen.getByRole('button', { name: view }));
    if (view === 'Data Explorer') await screen.findByRole('heading', { name: dashboard.person.name });

    await act(async () => {
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
