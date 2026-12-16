import { burnoutIndex, K_ANON } from './lib/scale.js'

// Only synthetic answers enter this module. Real aggregates come from team_radar.
export function sample(answer, now = new Date()) {
  const monday = new Date(now.getTime() + 10800000)
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7)
  const past = [[3,3,1],[4,4,2],[5,4,3],[4,3,1],[6,5,4],[7,6,6],[8,7,9]]
  const rows = past.map(([f,s,o]) => [[f-1,s,o],[f,s-1,o],[f+1,s+1,o]])
  rows.push([[8,7,9],[7,8,7],...(answer ? [answer] : [])])
  return rows.map((group,i) => {
    const n = group.length
    const week_start = new Date(+monday-(7-i)*604800000).toISOString().slice(0,10)
    const result = {week_start,respondents:n,is_visible:n>=K_ANON}
    if (!result.is_visible) return {...result,avg_fatigue:null,avg_stress:null,avg_overtime:null,burnout_index:null,red_zone_share:null}
    const avg = k => group.reduce((a,r)=>a+r[k],0)/n
    const half = k => Math.round(avg(k)*2)/2
    return {...result,avg_fatigue:half(0),avg_stress:half(1),avg_overtime:half(2),
      burnout_index:burnoutIndex(avg(0),avg(1),avg(2)),
      red_zone_share:Math.round(group.filter(([f,s])=>f>=8||s>=8).length*100/n)}
  })
}
