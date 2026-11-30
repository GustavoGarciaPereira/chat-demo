import { describe, expect, it } from 'vitest'
import { readMessageEvent } from './parseEvent.js'

describe('readMessageEvent', () => {
  it('reads a text block start', () => {
    expect(
      readMessageEvent({
        type: 'content_block_start',
        index: 0,
        content_block: { type: 'text', text: 'Olá' },
      })
    ).toEqual({
      type: 'content_block_start',
      index: 0,
      content_block: { type: 'text', text: 'Olá' },
    })
  })

  it('reads a text delta', () => {
    expect(
      readMessageEvent({
        type: 'content_block_delta',
        index: 1,
        delta: { type: 'text_delta', text: ' mundo' },
      })
    ).toEqual({
      type: 'content_block_delta',
      index: 1,
      delta: { type: 'text_delta', text: ' mundo' },
    })
  })

  it('reads the final stop reason and usage', () => {
    const usage = {
      input_tokens: 10,
      cache_creation_input_tokens: 0,
      cache_read_input_tokens: 5,
      output_tokens: 20,
    }

    expect(
      readMessageEvent({
        type: 'message_delta',
        delta: { stop_reason: 'end_turn' },
        usage,
      })
    ).toEqual({
      type: 'message_delta',
      delta: { stop_reason: 'end_turn', title: undefined },
      usage,
    })
  })

  it('drops unknown, malformed and invalid events', () => {
    expect(readMessageEvent({ type: 'ping' })).toBeNull()
    expect(
      readMessageEvent({
        type: 'content_block_start',
        index: 0,
        content_block: { type: 'text' },
      })
    ).toBeNull()
    expect(
      readMessageEvent({
        type: 'message_delta',
        delta: { stop_reason: 'something_else' },
      })
    ).toBeNull()
  })
})
