import { expect, it } from 'vitest'
import { ticketState } from '../src/components/lab/ticket.js'
import { projectLink } from '../src/components/study/links.js'

it('小镇票根还原时刻和事件，清除私人字段', () => {
  const events = [{tick:6,kind:'coffee',audience:[1,3,7]}]
  expect(ticketState('trumanworld',{events,tick:10,mask:3,compare:true,notes:'private'}))
    .toEqual({events,tick:10,mask:3,compare:true})
  expect(ticketState('trumanworld',{tick:10,events:[{kind:'invalid',tick:4}]})).toBeNull()
})
it('讨论发言与图谱视野不进入公开分享地址', () => {
  const resume = ticketState('article-mcp',{paper:'2304.03442',zoom:1.5,center:[.4,.3],query:'private'})
  expect(resume).toEqual({paper:'2304.03442',zoom:1.5,center:[.4,.3],mask:0})
  expect(ticketState('issuelab',{issue:61,voice:2})).toEqual({issue:61,voice:2,mask:0})
  expect(ticketState('issuelab',{issue:61,voice:8})).toBeNull()
  expect(new URL(projectLink({project:'article-mcp',lab:true,scene:{resume}})).hash)
    .toBe('#/study?project=article-mcp&lab=1')
})
