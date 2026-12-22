import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../js/db.js'
import { parseBackup } from '../js/backup.js'
import { nextTemplate, templates, makeDraft, completeDraft, previousExercises, estimatedMax, records } from '../js/training.js'

test('rotation respects split, same-day order, rest, custom sessions and backdating', () => {
  const data = fresh()
  assert.equal(nextTemplate(data).id, 'push')
  const log = (templateId, date='2026-02-02') => data.workouts.push({templateId,date})
  log('push')
  data.restDays.push('2026-02-03')
  assert.equal(nextTemplate(data).id,'pull')
  log('pull')
  assert.equal(nextTemplate(data).id,'legs')
  log('legs')
  assert.equal(nextTemplate(data).id,'push')
  log('upper','2026-02-05')
  log('custom','2026-02-06')
  log('push','2026-02-01')
  assert.equal(nextTemplate(data).id,'lower')
  assert.equal(nextTemplate(data,'2026-02-04').id,'push')
  log('lower','2026-02-07')
  assert.equal(nextTemplate(data).id,'upper')
})

test('edited templates override built-ins, completed workouts retain snapshots through backups', () => {
  const data = fresh()
  const day = '2026-03-01'
  data.exercises.push({id:'custom',name:'Trail run',kind:'cardio'})
  data.templates.push({id:'push',name:'A',exerciseIds:['bench','custom','dip','row']})
  data.restDays.push(day)
  assert.equal(templates(data).length,5)
  data.draft = makeDraft(data,nextTemplate(data),day,'session')
  assert.equal(completeDraft(data),false)
  const [lift,cardio,bw] = data.draft.exercises
  lift.sets.push({weight:120,reps:8})
  cardio.sets.push({minutes:30,miles:0})
  bw.sets.push({weight:0,reps:4})
  assert.deepEqual(parseBackup(JSON.stringify(data)),data)
  assert.equal(completeDraft(data),true)
  assert.equal(data.draft,null)
  data.templates[0].name = 'B'
  data.exercises[0].name = 'Track'
  assert.equal(data.workouts[0].name,'A')
  assert.equal(data.workouts[0].exercises[1].name,'Trail run')
  assert.equal(data.workouts[0].exercises.length,3)
  assert.deepEqual(data.restDays,[])
  assert.deepEqual(parseBackup(JSON.stringify(data)),data)
})

test('last time and PRs exclude future or later same-day entries, include earlier backfills', () => {
  const list = ['03','01','03','04','02'].map((day,i) => ({
    id:String(i), date:'2026-01-'+day, exercises:[{id:'bench',sets:[{weight:100,reps:i+1}]}]
  }))
  const earlier = previousExercises(list,list[2],'bench')
  assert.deepEqual(earlier.map(e=>e.sets[0].reps),[2,5,1])
  assert.equal(estimatedMax(150,1),150)
  assert.equal(estimatedMax(150,6),180)
  const sets = [{weight:100,reps:5},{weight:120,reps:3},{weight:100,reps:6},{weight:100,reps:6}]
  assert.deepEqual(records({kind:'lift',sets},earlier),[
    [], ['Heaviest','Most reps at this weight','Best estimated 1RM'], ['Most reps at this weight'], []
  ])
  assert.deepEqual(records({kind:'bodyweight',sets:[{weight:0,reps:8}]},[]),[['Most reps at this weight']])
  assert.deepEqual(records({kind:'cardio',sets:[{minutes:5,miles:1}]},[]),[[]])
})
