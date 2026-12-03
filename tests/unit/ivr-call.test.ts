import { describe, expect, it } from 'vitest'
import { CASE_ID, fresh, reducer, toSpeak, type Action, type CallState } from '@/components/features/ivr/call'
import { getCases, getIvrScenarios } from '@/data'

const run = (s: CallState, ...actions: Action[]) => actions.reduce(reducer, s)
const prompt = getIvrScenarios().find((x) => x.id === 'confirm')!.lines[0].text.bn
const paid = getIvrScenarios().find((x) => x.id === 'confirm')!.lines[2].text.bn

describe('hotline call: what is read aloud', () => {
  it('reads the prompt once it plays', () => {
    const s = run(fresh('confirm'), { type: 'start' }, { type: 'green' }, { type: 'tick' })
    expect(toSpeak(s, 0).map((x) => x.text)).toEqual([prompt])
  })

  it('never re-reads a prompt a key cut short (barge-in)', () => {
    const answered = run(fresh('confirm'), { type: 'start' }, { type: 'green' })
    expect(answered.queue).toHaveLength(1)
    const pressed = run(answered, { type: 'key', key: '1' })
    expect(pressed.entries.some((e) => e.kind === 'line' && e.text.bn === prompt)).toBe(true)
    expect(toSpeak(pressed, 0).map((x) => x.text)).not.toContain(prompt)
    // The next question plays normally and is read.
    const next = run(pressed, { type: 'tick' }, { type: 'tick' })
    expect(toSpeak(next, pressed.seq).map((x) => x.text)).toEqual([paid])
  })

  it('never reads the lines a hang-up flushes', () => {
    const pressed = run(fresh('confirm'), { type: 'start' }, { type: 'green' }, { type: 'tick' }, { type: 'key', key: '1' })
    const ended = run(pressed, { type: 'red' })
    expect(ended.phase).toBe('ended')
    expect(ended.queue).toHaveLength(0)
    expect(toSpeak(ended, pressed.seq)).toEqual([])
  })

  it('restart leaves nothing to show or say', () => {
    const s = run(fresh('problem'), { type: 'start' }, { type: 'green' }, { type: 'tick' }, { type: 'restart' })
    expect(s.entries).toHaveLength(0)
    expect(s.queue).toHaveLength(0)
    expect(toSpeak(s, 0)).toEqual([])
  })
})

describe('hotline call: the problem case', () => {
  it('uses the case the support data owns', () => {
    expect(CASE_ID).toBe(getCases().find((c) => c.ivrScenario === 'problem')!.id)
  })

  it('hands the problem call to a person and opens that case', () => {
    let s = run(fresh('problem'), { type: 'start' }, { type: 'green' }, { type: 'key', key: '2' }, { type: 'speak' }, { type: 'recorded' })
    while (s.queue.length) s = reducer(s, { type: 'tick' })
    expect(s.phase).toBe('handoff')
    expect(s.outcome).toBe('handoff')
    expect(s.agent).toHaveLength(2)
    expect(s.agent[1].text.en).toContain(CASE_ID)
    expect(s.agent[1].text.bn).toContain('C-১০৪২')
  })
})
