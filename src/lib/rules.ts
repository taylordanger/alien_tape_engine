import { rollNdM, yzeRoll } from './rolls'

export const panicTable: { [k:number]: string } = {
  0: 'Keeping Cool', 1: 'Spooked', 2: 'Noisy', 3: 'Twitchy', 4: 'Lose Item', 5: 'Paranoid', 6: 'Hesitant', 7: 'Freeze', 8: 'Seek Cover', 9: 'Scream', 10: 'Flee', 11: 'Frenzy'
}

export const stressResponseTable: { [k:number]: string } = {
  0: 'Keeping Cool', 1: 'Jumpy', 2: 'Tunnel Vision', 3: 'Aggravated', 4: 'Shakes', 5: 'Frantic', 6: 'Deflated'
}

export function computeBaseDice(attr:number, skill:number, modifiers:number=0){
  return Math.max(0, attr + skill + (modifiers||0))
}

export function performSkillRoll(baseDice:number, stressDice:number){
  const r = yzeRoll(baseDice, stressDice)
  const successes = [...r.base.rolls, ...r.stress.rolls].filter(d=>d>=5).length
  const stressTriggered = (r.stress.rolls || []).some(d=>d===6)
  return { roll: r, successes, stressTriggered }
}

export function panicRoll(stressLevel:number, resolve:number){
  const r = rollNdM(1,6)
  const total = r.total + (stressLevel||0) - (resolve||0)
  if(total <= 0) return { total, result: 'Keeping Cool' }
  const key = Math.min(total, 11)
  return { total, result: panicTable[key] || 'Catatonic' }
}

export function stressResponse(stressRoll:number){
  if(stressRoll <= 0) return 'Keeping Cool'
  if(stressRoll >= 7) return 'Mess Up'
  return stressResponseTable[stressRoll] || 'Keeping Cool'
}
