export type ChartRegion = 'zambia' | 'africa' | 'world'
export type ChartPeriod = 'week' | 'month' | 'all'

export const chartPeriods: Array<{ value: ChartPeriod; label: string; days: number | null }> = [
  { value: 'week', label: 'This week', days: 7 },
  { value: 'month', label: 'This month', days: 30 },
  { value: 'all', label: 'All time', days: null },
]

export const chartRegions: Array<{ value: ChartRegion; label: string }> = [
  { value: 'zambia', label: 'Zambia' },
  { value: 'africa', label: 'Africa' },
  { value: 'world', label: 'Global' },
]

const africanCountries = new Set([
  'algeria', 'angola', 'benin', 'botswana', 'burkina faso', 'burundi', 'cabo verde', 'cape verde', 'cameroon', 'central african republic', 'chad', 'comoros', 'congo', 'republic of the congo', 'democratic republic of the congo', 'drc', 'djibouti', 'egypt', 'equatorial guinea', 'eritrea', 'eswatini', 'swaziland', 'ethiopia', 'gabon', 'gambia', 'the gambia', 'ghana', 'guinea', 'guinea-bissau', 'ivory coast', "cote d'ivoire", 'kenya', 'lesotho', 'liberia', 'libya', 'madagascar', 'malawi', 'mali', 'mauritania', 'mauritius', 'morocco', 'mozambique', 'namibia', 'niger', 'nigeria', 'rwanda', 'sao tome and principe', 'senegal', 'seychelles', 'sierra leone', 'somalia', 'south africa', 'south sudan', 'sudan', 'tanzania', 'togo', 'tunisia', 'uganda', 'zambia', 'zimbabwe',
])

export function inChartRegion(country: string | null | undefined, region: ChartRegion) {
  if (region === 'world') return true
  const normalized = (country ?? '').trim().toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (!normalized) return false
  return region === 'zambia' ? normalized === 'zambia' : africanCountries.has(normalized)
}

export function chartLimit(region: ChartRegion) {
  return region === 'zambia' ? 50 : 100
}
