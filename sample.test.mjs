import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from './src/sample.js'
test('Two answers hide all metrics',()=>{
 const x=sample(null).at(-1)
 assert.equal(x.respondents,2)
 assert.equal(x.is_visible,false)
 for(const k of ['burnout_index','avg_stress','avg_fatigue','avg_overtime','red_zone_share']) assert.equal(x[k],null)
})
test('Third answer reveals eight weeks and correct rounded averages',()=>{
 const rows=sample([5,5,0])
 assert.equal(rows.length,8)
 const x=rows.at(-1)
 assert.equal(x.respondents,3)
 assert.equal(x.is_visible,true)
 assert.deepEqual([x.burnout_index,x.avg_fatigue,x.avg_stress,x.avg_overtime],[56,6.5,6.5,5.5])
})
test('Monday begins at midnight Moscow time',()=>{
 assert.equal(sample(null,new Date('2026-12-13T20:59Z')).at(-1).week_start,'2026-12-07')
 assert.equal(sample(null,new Date('2026-12-13T21:00Z')).at(-1).week_start,'2026-12-14')
})
