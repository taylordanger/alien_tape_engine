export type PortraitOption = {
  key: string
  label: string
  src: string
}

const portraitAssetModules = import.meta.glob('/assets/portraits/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default'
}) as Record<string, string>

export const PORTRAIT_OPTIONS: PortraitOption[] = [
  { key: 'gritty_survivor_1', label: 'Gritty Survivor 1', src: '/assets/portraits/gritty-survivor-1.svg' },
  { key: 'gritty_survivor_2', label: 'Gritty Survivor 2', src: '/assets/portraits/gritty-survivor-2.svg' },
  { key: 'gritty_survivor_3', label: 'Gritty Survivor 3', src: '/assets/portraits/gritty-survivor-3.svg' },
  { key: 'gritty_survivor_4', label: 'Gritty Survivor 4', src: '/assets/portraits/gritty-survivor-4.svg' },
  { key: 'gritty_survivor_5', label: 'Gritty Survivor 5', src: '/assets/portraits/gritty-survivor-5.svg' },
  { key: 'gritty_survivor_6', label: 'Gritty Survivor 6', src: '/assets/portraits/gritty-survivor-6.svg' },
  { key: 'cassette_fullbody_1', label: 'Cassette Fullbody 1', src: '/assets/portraits/cassette-fullbody-1.svg' },
  { key: 'cassette_fullbody_2', label: 'Cassette Fullbody 2', src: '/assets/portraits/cassette-fullbody-2.svg' },
  { key: 'cassette_fullbody_3', label: 'Cassette Fullbody 3', src: '/assets/portraits/cassette-fullbody-3.svg' },
  { key: 'cassette_fullbody_4', label: 'Cassette Fullbody 4', src: '/assets/portraits/cassette-fullbody-4.svg' },
  { key: 'cassette_fullbody_5', label: 'Cassette Fullbody 5', src: '/assets/portraits/cassette-fullbody-5.svg' },
  { key: 'cassette_fullbody_6', label: 'Cassette Fullbody 6', src: '/assets/portraits/cassette-fullbody-6.svg' },
  { key: 'marine', label: 'Colonial Marine', src: '/assets/portraits/marine.svg' },
  { key: 'marine_hardened', label: 'Marine (Hardened)', src: '/assets/portraits/marine-hardened.svg' },
  { key: 'pilot', label: 'Pilot', src: '/assets/portraits/pilot.svg' },
  { key: 'pilot_png', label: 'Pilot (PNG)', src: '/assets/portraits/pilot.png' },
  { key: 'pilot_ace', label: 'Pilot (Ace)', src: '/assets/portraits/pilot-ace.svg' },
  { key: 'scientist', label: 'Scientist', src: '/assets/portraits/scientist.svg' },
  { key: 'scientist_png', label: 'Scientist (PNG)', src: '/assets/portraits/scientist.png' },
  { key: 'scientist_quarantine', label: 'Scientist (Quarantine)', src: '/assets/portraits/scientist-quarantine.svg' },
  { key: 'medic', label: 'Medic', src: '/assets/portraits/medic.svg' },
  { key: 'medic_trauma', label: 'Medic (Trauma Team)', src: '/assets/portraits/medic-trauma.svg' },
  { key: 'roughneck', label: 'Roughneck', src: '/assets/portraits/roughneck.svg' },
  { key: 'roughneck_png', label: 'Roughneck (PNG)', src: '/assets/portraits/roughneck.png' },
  { key: 'roughneck_welder', label: 'Roughneck (Welder)', src: '/assets/portraits/roughneck-welder.svg' },
  { key: 'agent', label: 'Company Agent', src: '/assets/portraits/agent.svg' },
  { key: 'agent_blacksite', label: 'Company Agent (Blacksite)', src: '/assets/portraits/agent-blacksite.svg' },
  { key: 'synthetic', label: 'Synthetic', src: '/assets/portraits/synthetic.svg' },
  { key: 'synthetic_damaged', label: 'Synthetic (Damaged)', src: '/assets/portraits/synthetic-damaged.svg' },
  { key: 'drifter', label: 'Drifter', src: '/assets/portraits/drifter.svg' }
]

const dynamicPortraitOptions: PortraitOption[] = Object.entries(portraitAssetModules)
  .map(([assetPath, src]) => {
    const fileName = assetPath.split('/').pop() || assetPath
    const baseName = fileName.replace(/\.[^.]+$/, '')
    const key = `asset_${baseName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')}`
    const label = baseName
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
    return { key, label, src }
  })
  .sort((a, b) => a.label.localeCompare(b.label))

const seenSrc = new Set<string>()
export const ALL_PORTRAIT_OPTIONS: PortraitOption[] = [...PORTRAIT_OPTIONS, ...dynamicPortraitOptions].filter((option) => {
  if(seenSrc.has(option.src)) return false
  seenSrc.add(option.src)
  return true
})

const DEFAULT_PORTRAIT = '/assets/portraits/drifter.svg'

export function getPortraitForProfession(profession?: string): string {
  const p = (profession || '').toLowerCase().trim()
  if(!p) return DEFAULT_PORTRAIT
  if(p.includes('marine') || p.includes('soldier') || p.includes('security')) return '/assets/portraits/marine.svg'
  if(p.includes('pilot') || p.includes('nav') || p.includes('driver')) return '/assets/portraits/pilot.svg'
  if(p.includes('scientist') || p.includes('science') || p.includes('research')) return '/assets/portraits/scientist.svg'
  if(p.includes('medic') || p.includes('doctor') || p.includes('physician')) return '/assets/portraits/medic.svg'
  if(p.includes('roughneck') || p.includes('worker') || p.includes('engineer') || p.includes('mechanic')) return '/assets/portraits/roughneck.svg'
  if(p.includes('agent') || p.includes('company') || p.includes('executive')) return '/assets/portraits/agent.svg'
  if(p.includes('synthetic') || p.includes('android')) return '/assets/portraits/synthetic.svg'
  return DEFAULT_PORTRAIT
}

export function getRandomPortraitSrc(): string {
  const i = Math.floor(Math.random() * ALL_PORTRAIT_OPTIONS.length)
  return ALL_PORTRAIT_OPTIONS[i]?.src || DEFAULT_PORTRAIT
}
