import dashboard from './.snapshots/dashboard.json';

export default function ProfileName() {
  const [first, ...rest] = dashboard.person.name.trim().split(/\s+/);
  return <>{first}{rest.length > 0 && <> <em>{rest.join(' ')}</em></>}</>;
}
