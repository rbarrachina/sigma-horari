// Ordre EMT/52/2026 and Barcelona decree ANY2026-15675.
// The first date identifies the matching holiday in the user's previous calendar.
type Group = 'general' | 'barcelona' | 'special' | 'january';
type Holiday = [name: string, previous: string, proposed: string, group: Group];

const dates: Holiday[] = [
  ['Cap d’Any', '01-01', '01-01', 'general'],
  ['Reis', '01-06', '01-06', 'general'],
  ['Divendres Sant', '04-03', '03-26', 'general'],
  ['Dilluns de Pasqua', '04-06', '03-29', 'general'],
  ['Festa del Treball', '05-01', '05-01', 'general'],
  ['Segona Pasqua', '05-25', '05-17', 'barcelona'],
  ['Sant Joan', '06-24', '06-24', 'general'],
  ['Diada de Catalunya', '09-11', '09-11', 'general'],
  ['La Mercè', '09-24', '09-24', 'barcelona'],
  ['Festa Nacional d’Espanya', '10-12', '10-12', 'general'],
  ['Tots Sants', '11-01', '11-01', 'general'],
  ['Constitució', '12-06', '12-06', 'general'],
  ['Immaculada', '12-08', '12-08', 'general'],
  ['Vigília de Nadal', '12-24', '12-24', 'special'],
  ['Nadal', '12-25', '12-25', 'general'],
  ['Vigília de Cap d’Any', '12-31', '12-31', 'special'],
  ['Cap d’Any', '01-01', '01-01', 'january'],
  ['Reis', '01-06', '01-06', 'january'],
];

export function holidayComparison(previous: string[], current: string[], options: {
  barcelona: boolean; special: boolean; january: boolean;
}) {
  const prior = new Set(previous);
  const existing = new Set(current);
  const result = new Set(current);
  const rows = dates.map(([name, from, to, group]) => {
    const january = group === 'january';
    const old = (january ? '2027-' : '2026-') + from;
    const date = (january ? '2028-' : '2027-') + to;
    const before = prior.delete(old) ? old : '';
    const saved = existing.delete(date);
    const selected = group === 'general' || options[group];
    if (selected) result.add(date);
    return { name, before, date: selected || saved ? date : '', saved, january };
  }).filter(row => row.date || row.before);
  for (const before of prior) {
    if (!before.startsWith('2026-')) continue;
    const name = before === '2026-08-15' ? 'Assumpció' : before === '2026-12-26' ? 'Sant Esteve' : 'Altre festiu';
    rows.push({ name, before, date: '', saved: false, january: false });
  }
  for (const date of existing) {
    rows.push({ name: 'Festiu propi', before: '', date, saved: true, january: date.startsWith('2028-') });
  }
  const key = (row: typeof rows[number]) => (row.january ? '1' : '0') + (row.date || row.before).slice(5);
  rows.sort((a,b) => key(a).localeCompare(key(b)));
  return { rows, holidays: [...result].sort(), added: result.size - new Set(current).size };
}
