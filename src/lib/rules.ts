import { rollNdM, yzeRoll } from './rolls'

/**
 * panicTable maps a computed panic total to a human-friendly reaction.
 * Keys cover 0..11; higher totals are clamped when used.
 */
export const panicTable: { [k:number]: string } = {
  0: 'Keeping Cool', 1: 'Spooked', 2: 'Noisy', 3: 'Twitchy', 4: 'Lose Item', 5: 'Paranoid', 6: 'Hesitant', 7: 'Freeze', 8: 'Seek Cover', 9: 'Scream', 10: 'Flee', 11: 'Frenzy'
}

/**
 * stressResponseTable maps a stress-roll index to a short reaction.
 * Valid indices are 0..6; values outside this range are handled by callers.
 */
export const stressResponseTable: { [k:number]: string } = {
  0: 'Keeping Cool', 1: 'Jumpy', 2: 'Tunnel Vision', 3: 'Aggravated', 4: 'Shakes', 5: 'Frantic', 6: 'Deflated'
}

/**
 * computeBaseDice(attr, skill, modifiers)
 * Returns the number of base dice for a skill check by summing attribute,
 * skill, and optional modifiers. The result is clamped to a minimum of 0 so
 * negative dice counts are never returned.
 *
 * Parameters:
 * - attr: attribute value (number)
 * - skill: skill value (number)
 * - modifiers: optional numeric modifier (defaults to 0)
 */
export function computeBaseDice(attr:number, skill:number, modifiers:number=0){
  return Math.max(0, attr + skill + (modifiers||0))
}

/**
 * performSkillRoll(baseDice, stressDice)
 * Performs a combined roll using `yzeRoll` which returns separate base and
 * stress pools. This helper counts successes and detects whether stress was
 * triggered.
 *
 * Behavior notes:
 * - A die value of 5 or 6 counts as a success; successes are counted across
 *   both base and stress pools.
 * - Stress is considered triggered if any stress die equals 6.
 */
export function performSkillRoll(baseDice:number, stressDice:number){
  const r = yzeRoll(baseDice, stressDice)
  const successes = [...r.base.rolls, ...r.stress.rolls].filter(d=>d>=5).length
  const stressTriggered = (r.stress.rolls || []).some(d=>d===6)
  return { roll: r, successes, stressTriggered }
}

/**
 * panicRoll(stressLevel, resolve)
 * Rolls a single d6, adds the `stressLevel`, subtracts `resolve`, and looks
 * up the reaction in `panicTable`.
 *
 * - If the total is <= 0 the character is "Keeping Cool".
 * - Totals above the table range are clamped to the highest key (11).
 */
export function panicRoll(stressLevel:number, resolve:number){
  const r = rollNdM(1,6)
  const total = r.total + (stressLevel||0) - (resolve||0)
  if(total <= 0) return { total, result: 'Keeping Cool' }
  const key = Math.min(total, 11)
  return { total, result: panicTable[key] || 'Catatonic' }
}

/**
 * stressResponse(stressRoll)
 * Maps a numeric stress roll to a textual response. Inputs <= 0 yield
 * "Keeping Cool", inputs >= 7 yield a generic "Mess Up", otherwise the
 * `stressResponseTable` is used.
 */
export function stressResponse(stressRoll:number){
  if(stressRoll <= 0) return 'Keeping Cool'
  if(stressRoll >= 7) return 'Mess Up'
  return stressResponseTable[stressRoll] || 'Keeping Cool'
}
