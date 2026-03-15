import rules from '../data/alien-rules.json'

export const AlienData = rules as any

export function getTables(){
  return (AlienData.tables || []) as any[]
}

export function findTableByName(name: string){
  return getTables().find(t => t.name.toLowerCase() === name.toLowerCase())
}
