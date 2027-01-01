'use client'

import { useSyncExternalStore } from 'react'
import { DEFAULT_ANSWERS, LAST_STEP, sanitizeAnswers, type Answers } from '@/lib/buying-guide'

/**
 * The shopper's answers, kept on their device only: budget and insurance are
 * private, so they never go in the URL. Works without storage (private mode):
 * answers then last until the page closes.
 */
const KEY = 'buying-guide-v1'

export interface GuideState {
  answers: Answers
  /** Ticked checklist items, keyed by condition, row id and item */
  done: Record<string, boolean>
  /** Furthest step reached */
  reached: number
}

const EMPTY: GuideState = { answers: DEFAULT_ANSWERS, done: {}, reached: 1 }
let state: GuideState | null = null
const listeners = new Set<() => void>()

function read(): GuideState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!raw || typeof raw !== 'object') return EMPTY
    const done = raw.done && typeof raw.done === 'object' ? Object.fromEntries(Object.entries(raw.done).filter(([, v]) => v === true)) as Record<string, boolean> : {}
    const reached = Number.isInteger(raw.reached) && raw.reached >= 1 && raw.reached <= LAST_STEP ? raw.reached : 1
    return { answers: sanitizeAnswers(raw.answers), done, reached }
  } catch {
    return EMPTY
  }
}

const getSnapshot = () => (state ??= read())
const getServerSnapshot = () => EMPTY

function write(next: GuideState) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage is off or full: keep going in memory
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return
    state = null
    listener()
  }
  listeners.add(listener)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export const setAnswers = (change: Partial<Answers>) => write({ ...getSnapshot(), answers: { ...getSnapshot().answers, ...change } })
export const toggleDone = (key: string) => write({ ...getSnapshot(), done: { ...getSnapshot().done, [key]: !getSnapshot().done[key] } })
export const markReached = (step: number) => {
  if (step > getSnapshot().reached) write({ ...getSnapshot(), reached: step })
}
export const resetGuide = () => write(EMPTY)

export const useGuideState = () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
