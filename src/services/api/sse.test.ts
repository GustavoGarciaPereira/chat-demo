import { describe, expect, it } from 'vitest'
import { readServerSentEvents, ServerSentEventDecoder } from './sse.js'

describe('ServerSentEventDecoder', () => {
  it('dispatches a complete event on a blank line', () => {
    const decoder = new ServerSentEventDecoder()

    expect(decoder.push('event: delta\ndata: hello\n')).toEqual([])
    expect(decoder.push('\n')).toEqual([{ event: 'delta', data: 'hello', lastEventId: '' }])
  })

  it('joins multiline data and ignores keep-alive comments', () => {
    const decoder = new ServerSentEventDecoder()

    expect(decoder.push(': keep-alive\ndata: first\ndata: second\n\n')).toEqual([
      { event: 'message', data: 'first\nsecond', lastEventId: '' },
    ])
  })

  it('handles a CRLF split between chunks', () => {
    const decoder = new ServerSentEventDecoder()

    expect(decoder.push('data: hi\r')).toEqual([])
    expect(decoder.push('\n\r\n')).toEqual([{ event: 'message', data: 'hi', lastEventId: '' }])
  })

  it('keeps the last event id', () => {
    const decoder = new ServerSentEventDecoder()

    expect(decoder.push('id: 42\ndata: x\n\n')).toEqual([
      { event: 'message', data: 'x', lastEventId: '42' },
    ])
  })
})

describe('readServerSentEvents', () => {
  it('decodes UTF-8 split across byte chunks', async () => {
    const bytes = new TextEncoder().encode('data: olá 👋\n\n')
    const split = bytes.length - 3
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, split))
        controller.enqueue(bytes.slice(split))
        controller.close()
      },
    })
    const events = []

    for await (const event of readServerSentEvents(stream)) {
      events.push(event)
    }

    expect(events).toEqual([{ event: 'message', data: 'olá 👋', lastEventId: '' }])
  })

  it('cancels the reader when the signal aborts', async () => {
    let cancelled = false
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: one\n\n'))
      },
      cancel() {
        cancelled = true
      },
    })
    const controller = new AbortController()
    const iterator = readServerSentEvents(stream, controller.signal)

    expect(await iterator.next()).toEqual({
      value: { event: 'message', data: 'one', lastEventId: '' },
      done: false,
    })
    const next = iterator.next()
    controller.abort()
    await next
    expect(cancelled).toBe(true)
  })

  it('cancels the reader when the consumer stops early', async () => {
    let cancelled = false
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: one\n\ndata: two\n\n'))
      },
      cancel() {
        cancelled = true
      },
    })
    const iterator = readServerSentEvents(stream)

    await iterator.next()
    await iterator.return(undefined)

    expect(cancelled).toBe(true)
  })
})
