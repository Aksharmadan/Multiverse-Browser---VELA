import { describe, expect, it } from 'vitest'
import { classifyInput, isNavigableUrl, DEFAULT_SEARCH_URL } from '../src/shared/navigation'

describe('classifyInput', () => {
  it('navigates to fully-qualified https URLs', () => {
    expect(classifyInput('https://example.com/path')).toEqual({
      kind: 'navigate',
      url: 'https://example.com/path'
    })
  })

  it('upgrades bare hostnames to https', () => {
    const intent = classifyInput('news.ycombinator.com')
    expect(intent).toEqual({ kind: 'navigate', url: 'https://news.ycombinator.com' })
  })

  it('recognizes hostnames with paths', () => {
    expect(classifyInput('github.com/anthropics')).toEqual({
      kind: 'navigate',
      url: 'https://github.com/anthropics'
    })
  })

  it('recognizes localhost with ports', () => {
    expect(classifyInput('localhost:5173')).toEqual({
      kind: 'navigate',
      url: 'https://localhost:5173'
    })
  })

  it('treats multi-word input as a search', () => {
    const intent = classifyInput('best espresso in lisbon')
    expect(intent.kind).toBe('search')
    if (intent.kind === 'search') {
      expect(intent.url).toBe(`${DEFAULT_SEARCH_URL}best%20espresso%20in%20lisbon`)
    }
  })

  it('treats single non-host words as a search', () => {
    expect(classifyInput('weather').kind).toBe('search')
  })

  it('rejects disallowed schemes outright', () => {
    expect(classifyInput('javascript://alert(1)')).toEqual({ kind: 'rejected' })
    expect(classifyInput('file:///etc/passwd')).toEqual({ kind: 'rejected' })
  })

  it('rejects empty and whitespace input', () => {
    expect(classifyInput('   ')).toEqual({ kind: 'rejected' })
  })
})

describe('isNavigableUrl', () => {
  it('allows http(s) and about', () => {
    expect(isNavigableUrl('https://example.com')).toBe(true)
    expect(isNavigableUrl('http://localhost:3000')).toBe(true)
    expect(isNavigableUrl('about:blank')).toBe(true)
  })

  it('blocks everything else', () => {
    expect(isNavigableUrl('javascript:alert(1)')).toBe(false)
    expect(isNavigableUrl('file:///etc/passwd')).toBe(false)
    expect(isNavigableUrl('data:text/html,<script>')).toBe(false)
    expect(isNavigableUrl('not a url')).toBe(false)
  })
})
