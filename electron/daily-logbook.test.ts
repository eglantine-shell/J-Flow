import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { buildLogbookEntryForDate, ensurePreviousDayLogbook } from './daily-logbook'
import { getSqliteAppData, replaceSqliteSnapshot } from './sqlite'
import { sqliteTestSeedAppData } from './test-fixtures'

const tempDirectories: string[] = []

beforeAll(() => vi.stubEnv('TZ', 'Asia/Shanghai'))
afterAll(() => vi.unstubAllEnvs())

const createTempDirectory = async (prefix: string) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), prefix))
  tempDirectories.push(directory)
  return directory
}

afterEach(async () => {
  await Promise.all(
    tempDirectories.splice(0).map(async (directory) => {
      await rm(directory, { recursive: true, force: true })
    }),
  )
})

describe('electron/daily-logbook', () => {
  it.each([
    ['2026-05-13T16:00:00.000Z', '00:00'],
    ['2026-05-13T23:59:59.000Z', '07:59'],
    ['2026-05-14T00:00:00.000Z', '08:00'],
    ['2026-05-14T15:59:59.000Z', '23:59'],
    ['2026-05-14T01:30:00+08:00', '01:30'],
    ['2026-05-13T18:30:00-07:00', '09:30'],
  ])('archives completed and deleted items by local date for %s', (timestamp, time) => {
    const baseItem = {
      id: 'local-completed',
      date: '2026-05-12',
      timeBlock: 'day' as const,
      timeBlockSource: 'default_day' as const,
      sortOrder: 1,
      source: 'manual_temporary' as const,
      title: '跨日事项',
      isNecessary: false,
      requiresPreparation: false,
      preparationNotes: '',
      isSegmented: false,
      isStepped: false,
      currentStep: '',
      nextStep: '',
      plannedSteps: [],
      progressState: 'completed' as const,
      progressPercent: 100,
      status: 'completed' as const,
      createdAt: '2026-05-12T09:00:00.000Z',
      updatedAt: timestamp,
      completedAt: timestamp,
    }
    const appData = {
      ...sqliteTestSeedAppData,
      dayPlanItems: [
        baseItem,
        { ...baseItem, id: 'local-deleted', status: 'deleted' as const, completedAt: undefined, deletedAt: timestamp },
      ],
    }

    expect(buildLogbookEntryForDate(appData, '2026-05-14').snapshotItems).toEqual([
      expect.objectContaining({ id: 'local-completed', status: 'completed', time }),
      expect.objectContaining({ id: 'local-deleted', status: 'deleted' }),
    ])
    expect(buildLogbookEntryForDate(appData, '2026-05-13').snapshotItems).toEqual([])
    expect(buildLogbookEntryForDate(appData, '2026-05-15').snapshotItems).toEqual([])
  })

  it('creates the previous day logbook snapshot once from the current sqlite state', async () => {
    const dataPath = await createTempDirectory('j-flow-daily-logbook-')

    replaceSqliteSnapshot(dataPath, {
      ...sqliteTestSeedAppData,
      dayPlanItems: [
        {
          id: 'completed-1',
          date: '2026-05-25',
          originDate: '2026-05-25',
          timeBlock: 'day',
          timeBlockSource: 'default_day',
          sortOrder: 1,
          source: 'manual_temporary',
          title: '白天已完成事项',
          isNecessary: false,
          requiresPreparation: false,
          preparationNotes: '',
          isSegmented: false,
          isStepped: true,
          currentStep: '第一步',
          nextStep: '第二步',
          plannedSteps: ['第二步'],
          progressState: 'completed',
          progressPercent: 100,
          status: 'completed',
          createdAt: '2026-05-25T09:00:00.000Z',
          updatedAt: '2026-05-25T10:00:00.000Z',
          completedAt: '2026-05-25T10:00:00.000Z',
        },
        {
          id: 'pending-1',
          date: '2026-05-25',
          originDate: '2026-05-25',
          deadlineDate: '2026-05-25',
          timeBlock: 'night',
          timeBlockSource: 'manual_night',
          sortOrder: 2,
          source: 'decision_selected',
          title: '晚上未完成必要分次事项',
          isNecessary: true,
          requiresPreparation: false,
          preparationNotes: '',
          isSegmented: true,
          isStepped: false,
          currentStep: '',
          nextStep: '',
          plannedSteps: [],
          progressState: 'in_progress',
          progressPercent: 50,
          status: 'pending',
          createdAt: '2026-05-25T20:00:00.000Z',
          updatedAt: '2026-05-25T21:00:00.000Z',
        },
        {
          id: 'deleted-1',
          date: '2026-05-25',
          originDate: '2026-05-25',
          timeBlock: 'day',
          timeBlockSource: 'default_day',
          sortOrder: 3,
          source: 'manual_temporary',
          title: '删除的分步事项',
          isNecessary: false,
          requiresPreparation: false,
          preparationNotes: '',
          isSegmented: false,
          isStepped: true,
          currentStep: '收尾',
          nextStep: '',
          plannedSteps: [],
          progressState: 'not_started',
          progressPercent: 0,
          status: 'deleted',
          createdAt: '2026-05-25T20:30:00+08:00',
          updatedAt: '2026-05-25T21:30:00+08:00',
          deletedAt: '2026-05-25T21:30:00+08:00',
        },
      ],
      segmentedProgressLogs: [
        {
          date: '2026-05-25',
          itemId: 'pending-1',
          titleSnapshot: '晚上未完成必要分次事项',
          isNecessary: true,
          fromProgress: 30,
          toProgress: 50,
        },
      ],
    })

    const firstResult = ensurePreviousDayLogbook(dataPath, new Date('2026-05-26T09:00:00.000Z'))
    const secondResult = ensurePreviousDayLogbook(dataPath, new Date('2026-05-26T09:05:00.000Z'))
    const appData = getSqliteAppData(dataPath)

    expect(firstResult.created).toBe(true)
    expect(secondResult.created).toBe(false)
    expect(appData?.logbookEntries).toHaveLength(1)
    expect(appData?.logbookEntries[0]?.date).toBe('2026-05-25')
    expect(appData?.logbookEntries[0]?.snapshotItems).toEqual([
      expect.objectContaining({
        id: 'completed-1',
        status: 'completed',
        titleSnapshot: '白天已完成事项：第一步',
        time: '18:00',
      }),
      expect.objectContaining({
        id: 'pending-1',
        status: 'pending',
        isNecessary: true,
        isPicked: true,
        isSegmented: true,
        progressText: '已推进 30%→50%',
        deadlineDate: '2026-05-25',
        deadlineStatus: 'normal',
      }),
      expect.objectContaining({
        id: 'deleted-1',
        status: 'deleted',
        titleSnapshot: '删除的分步事项：收尾',
      }),
    ])
  })
})
