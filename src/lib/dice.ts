export function rollDice(count: number, sides: number){
  const rolls: number[] = []
  for(let i=0;i<count;i++) rolls.push(Math.floor(Math.random()*sides)+1)
  const total = rolls.reduce((a,b)=>a+b,0)
  return { rolls, total }
}
