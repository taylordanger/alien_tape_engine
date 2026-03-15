type RollResult = { total: number, rolls: number[] }

export function rollNdM(n: number, m: number): RollResult{
  const rolls: number[] = []
  for(let i=0;i<n;i++) rolls.push(Math.floor(Math.random()*m)+1)
  return { total: rolls.reduce((a,b)=>a+b,0), rolls }
}

export function evaluateFormula(formula: string): RollResult{
  // support simple terms joined by + where terms can be 'A*B' and A/B can be integer or NdM
  const rollsAll: number[] = []
  const terms = formula.split('+').map(t=>t.trim())
  let total = 0
  for(const term of terms){
    if(term.includes('*')){
      const factors = term.split('*').map(f=>f.trim())
      const factorVals = factors.map(f => {
        const m = f.match(/^(\d+)d(\d+)$/i)
        if(m){ const r = rollNdM(parseInt(m[1]), parseInt(m[2])); rollsAll.push(...r.rolls); return r.total }
        const n = parseInt(f)
        return isNaN(n) ? 0 : n
      })
      total += factorVals.reduce((a,b)=>a*b,1)
    } else {
      const m = term.match(/^(\d+)d(\d+)$/i)
      if(m){ const r = rollNdM(parseInt(m[1]), parseInt(m[2])); rollsAll.push(...r.rolls); total += r.total }
      else { const n = parseInt(term); if(!isNaN(n)) total += n }
    }
  }
  return { total, rolls: rollsAll }
}

export function rollD66(){
  const tens = rollNdM(1,6).total
  const ones = rollNdM(1,6).total
  // D66 = 10*tens + ones
  return { total: tens*10 + ones, rolls: [tens, ones] }
}

export function rollTable(table: any, modifier = 0){
  // Evaluate table.formula (basic) and find matching result by range
  const formula = table.formula || '1d6'
  let res: RollResult
  if(formula.includes('1d6*10')){
    // handle D66 pattern like '10*1d6+1d6'
    res = rollD66()
  } else {
    res = evaluateFormula(formula)
  }
  const value = res.total + (modifier||0)
  const found = (table.results || []).find((r: any) => {
    if(!r.range) return false
    const [lo,hi] = r.range
    return value >= lo && value <= hi
  })
  return { roll: res, value, result: found }
}

export function yzeRoll(baseDice: number, stressDice: number){
  const base = rollNdM(baseDice,6)
  const stress = rollNdM(stressDice,6)
  return { base, stress }
}
