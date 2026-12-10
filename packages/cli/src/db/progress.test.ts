import { mkdtempSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('os', async (importOriginal) => ({
  ...await importOriginal<typeof import('os')>(),
  homedir: () => home,
}))

vi.mock('fs', async (importOriginal) => {
  const fs = await importOriginal<typeof import('fs')>()
  return { ...fs, renameSync: vi.fn(fs.renameSync) }
})

let home: string
let progressDir: string
let progressPath: string

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'investec-progress-test-'))
  progressDir = join(home, '.investec-game')
  progressPath = join(progressDir, 'progress.json')
  vi.resetModules()
})

afterEach(() => {
  vi.clearAllMocks()
  rmSync(home, { recursive: true, force: true })
})

describe('progress storage', () => {
  it('creates the first save and preserves fields from a legacy save on update', async () => {
    const { getCurrentLevelId, getUnlockedHints, setCurrentLevel } = await import('./progress.js')
    expect(getCurrentLevelId()).toBeNull()
    setCurrentLevel('s1-l1')
    expect(getCurrentLevelId()).toBe('s1-l1')

    writeFileSync(progressPath, JSON.stringify({ hintUnlocks: { 's1-l1': [1] } }))
    setCurrentLevel('s2-l1')

    expect(getCurrentLevelId()).toBe('s2-l1')
    expect(getUnlockedHints('s1-l1')).toEqual([1])
    expect(readdirSync(progressDir)).toEqual(['progress.json'])
  })

  it.each(['{"progress":', 'null'])('preserves an unreadable save (%s)', async (contents) => {
    mkdirSync(progressDir)
    writeFileSync(progressPath, contents)
    const { getAllProgress, ProgressStoreError, setCurrentLevel } = await import('./progress.js')

    expect(() => getAllProgress()).toThrow(ProgressStoreError)
    expect(() => setCurrentLevel('s1-l1')).toThrow('The file was preserved')
    expect(readFileSync(progressPath, 'utf-8')).toBe(contents)
  })

  it('keeps the previous save and removes the temporary file if replacement fails', async () => {
    const { setCurrentLevel } = await import('./progress.js')
    setCurrentLevel('s1-l1')
    const previousSave = readFileSync(progressPath, 'utf-8')

    vi.mocked(renameSync).mockImplementationOnce(() => {
      throw new Error('simulated replacement failure')
    })

    expect(() => setCurrentLevel('s2-l1')).toThrow('Could not save progress')
    expect(readFileSync(progressPath, 'utf-8')).toBe(previousSave)
    expect(readdirSync(progressDir)).toEqual(['progress.json'])
  })
})
