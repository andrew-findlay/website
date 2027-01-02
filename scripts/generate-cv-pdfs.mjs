import { readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import { createElement as h } from 'react';
import { Document, Font, Link, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer';

const snapshot = new URL('../.snapshots/dashboard.json', import.meta.url);
const output = new URL('../static/', import.meta.url);
const cv = JSON.parse(await readFile(snapshot, 'utf8'));

const monthYear = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? monthYear.format(new Date(date)) : date;
}

function roleDates(role) {
  return [formatDate(role.start_date), role.is_current ? 'Present' : formatDate(role.end_date)]
    .filter(Boolean).join(' – ');
}

function educationDates({ start_year, end_year }) {
  return [...new Set([start_year, end_year].filter(Boolean))].join(' – ');
}

function contactLink({ kind, value }) {
  if (kind === 'email') return `mailto:${value}`;
  if (kind === 'phone') return `tel:${value.replace(/[^+\d]/g, '')}`;
  if (kind === 'website') return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

Font.registerHyphenationCallback(word => [word]);

const skillGroups = Map.groupBy(cv.skills, ({ category }) => category);

function createStyles(editorial) {
  const accent = editorial ? '#A3301D' : '#111111';
  return StyleSheet.create({
    page: {
      backgroundColor: editorial ? '#FAF6ED' : '#FFFFFF',
      color: '#161412',
      fontFamily: 'Helvetica',
      fontSize: editorial ? 9.7 : 10.5,
      lineHeight: editorial ? 1.26 : 1.18,
      paddingTop: editorial ? 42 : 38,
      paddingHorizontal: editorial ? 43 : 38,
      paddingBottom: editorial ? 47 : 38,
    },
    name: {
      fontFamily: editorial ? 'Times-Roman' : 'Helvetica-Bold',
      fontSize: editorial ? 44 : 27,
      lineHeight: 1.05,
      marginBottom: 5,
    },
    headline: {
      fontSize: editorial ? 13 : 12,
      color: accent,
      marginBottom: 8,
    },
    contact: { fontSize: editorial ? 8.5 : 10, marginBottom: 3 },
    link: { color: '#161412', textDecoration: editorial ? 'none' : 'underline' },
    intro: { marginTop: 11 },
    sectionTitle: {
      borderTopWidth: editorial ? 0.8 : 0,
      borderTopColor: accent,
      paddingTop: editorial ? 6 : 0,
      color: accent,
      fontFamily: 'Helvetica-Bold',
      fontSize: editorial ? 10 : 13,
      letterSpacing: editorial ? 1.3 : 0,
      marginTop: editorial ? 14 : 13,
      marginBottom: 6,
      textTransform: editorial ? 'uppercase' : 'none',
    },
    role: { marginBottom: editorial ? 11 : 9 },
    roleTitle: { fontFamily: 'Helvetica-Bold', fontSize: editorial ? 11 : 11.5 },
    dates: { fontSize: editorial ? 8.5 : 9.5, marginTop: 1, marginBottom: 3 },
    bullet: { marginTop: 2, paddingLeft: 10, textIndent: -10 },
    detail: { marginBottom: 4 },
    strong: { fontFamily: 'Helvetica-Bold' },
    runningHead: {
      color: accent,
      fontFamily: 'Helvetica-Bold',
      fontSize: 8,
      letterSpacing: 0.9,
      textTransform: 'uppercase',
    },
    footer: {
      position: 'absolute',
      bottom: 24,
      left: 43,
      right: 43,
      borderTopWidth: 0.5,
      borderTopColor: accent,
      paddingTop: 5,
      textAlign: 'right',
      fontSize: 8,
      color: accent,
    },
  });
}

function createCv(editorial) {
  const styles = createStyles(editorial);

  function section(title) {
    return h(Text, { style: styles.sectionTitle, minPresenceAhead: 32 }, title);
  }

  function contactText(value, src, key) {
    return src ? h(Link, { key, src, style: styles.link }, value) : value;
  }

  const contacts = cv.contact_methods.map((contact, index) =>
    contactText(contact.value, contactLink(contact), index));
  const profiles = cv.social_profiles.map(({ url }, index) =>
    contactText(editorial ? url.replace(/^https?:\/\//i, '').replace(/\/$/, '') : url, url, index));

  function contactRow(values) {
    return h(Text, { style: styles.contact },
      values.flatMap((value, index) => index ? ['  |  ', value] : [value]));
  }

  const header = h(View, null,
    h(Text, { style: styles.name }, cv.person.name),
    h(Text, { style: styles.headline }, cv.person.headline),
    contactRow([cv.person.location, ...contacts]),
    contactRow(profiles),
    h(Text, { style: styles.intro }, cv.person.summary));

  function role(row) {
    return h(View, { key: `${row.employer}-${row.title}-${row.start_date}`, style: styles.role, wrap: false },
      h(Text, { style: styles.roleTitle }, `${row.title} | ${row.employer}`),
      h(Text, { style: styles.dates }, roleDates(row)),
      h(Text, null, row.summary),
      row.achievements.map((achievement, index) =>
        h(Text, { key: index, style: styles.bullet }, `•  ${achievement}`)));
  }

  function detail(key, label, content) {
    return h(Text, { key, style: styles.detail, wrap: false },
      h(Text, { style: styles.strong }, label), '  ', content);
  }

  const skills = h(View, null, section('Skills'),
    [...skillGroups].map(([category, rows]) =>
      detail(category, category, rows.map(({ skill }) => skill).join(', '))));
  const education = h(View, null, section('Education'),
    cv.education.map(row =>
      detail(row.institution + row.credential, row.institution,
        [row.credential, row.field_of_study, educationDates(row)].filter(Boolean).join(' | '))));
  const certifications = cv.certifications.length > 0 && h(View, { wrap: false }, section('Certifications'),
    cv.certifications.map(row => detail(row.name, row.name,
      [row.issuer, row.issue_year].filter(Boolean).join(' | '))));

  function page(...content) {
    return h(Page, { size: 'A4', style: styles.page }, ...content,
      editorial && h(Text, { style: styles.footer, fixed: true,
        render: ({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}` }));
  }

  const pages = editorial
    ? [
      page(header, section('Experience'), cv.experience.slice(0, 3).map(role), skills),
      page(h(Text, { style: styles.runningHead }, cv.person.name),
        section('Experience continued'), cv.experience.slice(3).map(role), education, certifications),
    ]
    : [page(header, section('Experience'), cv.experience.map(role), skills, education, certifications)];

  return h(Document, {
    title: `${cv.person.name} — ${editorial ? 'CV' : 'Plain CV'}`,
    author: cv.person.name,
    language: 'en-GB',
    creationDate: new Date(0),
  }, ...pages);
}

const files = [
  { name: 'Andrew-Findlay-CV.pdf', editorial: true, minimum: 2, maximum: 2 },
  { name: 'Andrew-Findlay-CV-Plain.pdf', editorial: false, minimum: 1, maximum: 3 },
];

const rendered = await Promise.all(files.map(async ({ name, editorial, minimum, maximum }) => {
  const pdf = await renderToBuffer(createCv(editorial));
  // The renderer writes page dictionaries and media boxes outside compressed streams.
  const source = pdf.toString('latin1');
  const pages = [...source.matchAll(/\/Type\s*\/Page\s+\/Parent\s+[^\n]+\s+\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/g)];
  if (!source.startsWith('%PDF-') || pages.length < minimum || pages.length > maximum ||
    pages.some(([, width, height]) => Math.abs(Number(width) - 595.28) > 0.01 ||
      Math.abs(Number(height) - 841.89) > 0.01)) {
    throw new Error(`${name} must have ${minimum === maximum ? minimum : `${minimum}–${maximum}`} A4 pages; found ${pages.length}`);
  }
  return { name, pdf };
}));

await Promise.all(rendered.map(({ name, pdf }) => writeFile(new URL(name, output), pdf)));
