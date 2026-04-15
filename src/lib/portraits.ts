export type PortraitOption = {
  key: string
  label: string
  src: string
}

export const PORTRAIT_OPTIONS: PortraitOption[] = [
  { key: 'gritty_survivor_1', label: 'Gritty Survivor 1', src: '/assets/portraits/cassette-fullbody-1.svg' },
  { key: 'gritty_survivor_2', label: 'Gritty Survivor 2', src: '/assets/portraits/cassette-fullbody-2.svg' },
  { key: 'gritty_survivor_3', label: 'Gritty Survivor 3', src: '/assets/portraits/cassette-fullbody-3.svg' },
  { key: 'gritty_survivor_4', label: 'Gritty Survivor 4', src: '/assets/portraits/cassette-fullbody-4.svg' },
  { key: 'gritty_survivor_5', label: 'Gritty Survivor 5', src: '/assets/portraits/cassette-fullbody-5.svg' },
  { key: 'gritty_survivor_6', label: 'Gritty Survivor 6', src: '/assets/portraits/cassette-fullbody-6.svg' },
  { key: 'marine', label: 'Colonial Marine', src: '/assets/portraits/marine.svg' },
  { key: 'marine_hardened', label: 'Marine (Hardened)', src: '/assets/portraits/marine-hardened.svg' },
  { key: 'pilot', label: 'Pilot', src: '/assets/portraits/pilot.svg' },
  { key: 'pilot_ace', label: 'Pilot (Ace)', src: '/assets/portraits/pilot-ace.svg' },
  { key: 'scientist', label: 'Scientist', src: '/assets/portraits/scientist.svg' },
  { key: 'scientist_quarantine', label: 'Scientist (Quarantine)', src: '/assets/portraits/scientist-quarantine.svg' },
  { key: 'medic', label: 'Medic', src: '/assets/portraits/medic.svg' },
  { key: 'medic_trauma', label: 'Medic (Trauma Team)', src: '/assets/portraits/medic-trauma.svg' },
  { key: 'roughneck', label: 'Roughneck', src: '/assets/portraits/roughneck.svg' },
  { key: 'roughneck_welder', label: 'Roughneck (Welder)', src: '/assets/portraits/roughneck-welder.svg' },
  { key: 'agent', label: 'Company Agent', src: '/assets/portraits/agent.svg' },
  { key: 'agent_blacksite', label: 'Company Agent (Blacksite)', src: '/assets/portraits/agent-blacksite.svg' },
  { key: 'synthetic', label: 'Synthetic', src: '/assets/portraits/synthetic.svg' },
  { key: 'synthetic_damaged', label: 'Synthetic (Damaged)', src: '/assets/portraits/synthetic-damaged.svg' },
  { key: 'drifter', label: 'Drifter', src: '/assets/portraits/drifter.svg' }
]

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
  const i = Math.floor(Math.random() * PORTRAIT_OPTIONS.length)
  return PORTRAIT_OPTIONS[i]?.src || DEFAULT_PORTRAIT
}
