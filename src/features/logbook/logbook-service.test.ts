import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  buildLogbookEntryForDate,
  buildLogbookMarkdown,
  refreshExistingLogbookEntryForDate,
} from '@/features/logbook/logbook-service'
import { mockSeedAppData } from '@/mocks'

beforeAll(() => vi.stubEnv('TZ', 'Asia/Shanghai'))
afterAll(() => vi.unstubAllEnvs())

describe('buildLogbookEntryForDate', () => {
  it.each([
    ['2026-05-13T16:00:00.000Z', '00:00'],
    ['2026-05-13T23:59:59.000Z', '07:59'],
    ['2026-05-14T00:00:00.000Z', '08:00'],
    ['2026-05-14T15:59:59.000Z', '23:59'],
    ['2026-05-14T01:30:00+08:00', '01:30'],
    ['2026-05-13T18:30:00-07:00', '09:30'],
  ])('archives completed and deleted items by local date for %s', (timestamp, time) => {
    const baseItem = {
      ...mockSeedAppData.dayPlanItems[0],
      id: 'local-completed',
      date: '2026-05-12',
      title: '跨日事项',
      isNecessary: false,
      isStepped: false,
      currentStep: '',
      status: 'completed' as const,
      completedAt: timestamp,
    }
    const appData = {
      ...mockSeedAppData,
      dayPlanItems: [
        baseItem,
        { ...baseItem, id: 'local-deleted', status: 'deleted' as const, completedAt: undefined, deletedAt: timestamp },
      ],
    }

    const entry = buildLogbookEntryForDate(appData, '2026-05-14')
    expect(entry.snapshotItems).toEqual([
      expect.objectContaining({ id: 'local-completed', status: 'completed', time }),
      expect.objectContaining({ id: 'local-deleted', status: 'deleted' }),
    ])
    expect(buildLogbookEntryForDate(appData, '2026-05-13').snapshotItems).toEqual([])
    expect(buildLogbookEntryForDate(appData, '2026-05-15').snapshotItems).toEqual([])

    const archivedEntry = { ...entry, snapshotItems: [], remark: '保留备注' }
    const refreshed = refreshExistingLogbookEntryForDate(
      { ...appData, logbookEntries: [archivedEntry] },
      '2026-05-14',
    )
    expect(refreshed.logbookEntries[0]).toEqual({ ...entry, remark: '保留备注' })
  })

  it('uses stepped display titles in snapshots', () => {
    const entry = buildLogbookEntryForDate(
      {
        ...mockSeedAppData,
        dayPlanItems: [
          {
            id: 'stepped-completed',
            date: '2026-05-14',
            originDate: '2026-05-14',
            timeBlock: 'day',
            timeBlockSource: 'default_day',
            sortOrder: 1,
            source: 'manual_temporary',
            title: '读书',
            isNecessary: false,
            requiresPreparation: false,
            preparationNotes: '',
            isSegmented: false,
            isStepped: true,
            currentStep: '第一章',
            nextStep: '第二章',
            plannedSteps: ['第二章'],
            progressState: 'completed',
            progressPercent: 100,
            status: 'completed',
            createdAt: '2026-05-14T08:00:00.000Z',
            updatedAt: '2026-05-14T08:30:00.000Z',
            completedAt: '2026-05-14T08:30:00.000Z',
          },
        ],
      },
      '2026-05-14',
    )

    expect(entry.snapshotItems[0]?.titleSnapshot).toBe('读书：第一章')
  })

  it('builds a single snapshot list with completed, pending, and deleted items', () => {
    const entry = buildLogbookEntryForDate(
      {
        ...mockSeedAppData,
        dayPlanItems: [
          {
            id: 'completed-overdue',
            date: '2026-05-13',
            originDate: '2026-05-13',
            deadlineDate: '2026-05-13',
            timeBlock: 'day',
            timeBlockSource: 'default_day',
            sortOrder: 1,
            source: 'manual_temporary',
            title: '逾期完成必要事项',
            isNecessary: true,
            requiresPreparation: false,
            preparationNotes: '',
            isSegmented: false,
            progressState: 'completed',
            progressPercent: 100,
            status: 'completed',
            createdAt: '2026-05-13T08:00:00.000Z',
            updatedAt: '2026-05-14T01:20:00.000Z',
            completedAt: '2026-05-14T01:20:00.000Z',
          },
          {
            id: 'picked-completed',
            date: '2026-05-14',
            originDate: '2026-05-14',
            timeBlock: 'day',
            timeBlockSource: 'default_day',
            sortOrder: 2,
            source: 'decision_selected',
            title: '已完成拔草事项',
            isNecessary: false,
            requiresPreparation: false,
            preparationNotes: '',
            isSegmented: false,
            progressState: 'completed',
            progressPercent: 100,
            status: 'completed',
            createdAt: '2026-05-14T08:00:00.000Z',
            updatedAt: '2026-05-14T08:30:00.000Z',
            completedAt: '2026-05-14T08:30:00.000Z',
          },
          {
            id: 'segmented-overdue-pending',
            date: '2026-05-14',
            originDate: '2026-05-14',
            deadlineDate: '2026-05-13',
            timeBlock: 'day',
            timeBlockSource: 'default_day',
            sortOrder: 1,
            source: 'manual_temporary',
            title: '未完成分次必要事项',
            isNecessary: true,
            requiresPreparation: false,
            preparationNotes: '',
            isSegmented: true,
            progressState: 'in_progress',
            progressPercent: 50,
            status: 'pending',
            createdAt: '2026-05-14T09:00:00.000Z',
            updatedAt: '2026-05-14T09:00:00.000Z',
          },
          {
            id: 'segmented-pending',
            date: '2026-05-14',
            originDate: '2026-05-14',
            timeBlock: 'day',
            timeBlockSource: 'default_day',
            sortOrder: 2,
            source: 'manual_temporary',
            title: '未完成分次事项',
            isNecessary: false,
            requiresPreparation: false,
            preparationNotes: '',
            isSegmented: true,
            progressState: 'in_progress',
            progressPercent: 10,
            status: 'pending',
            createdAt: '2026-05-14T09:10:00.000Z',
            updatedAt: '2026-05-14T09:10:00.000Z',
          },
          {
            id: 'plain-pending',
            date: '2026-05-14',
            originDate: '2026-05-14',
            deadlineDate: '2026-05-16',
            timeBlock: 'day',
            timeBlockSource: 'default_day',
            sortOrder: 3,
            source: 'manual_temporary',
            title: '未完成必要事项',
            isNecessary: true,
            requiresPreparation: false,
            preparationNotes: '',
            isSegmented: false,
            progressState: 'not_started',
            progressPercent: 0,
            status: 'pending',
            createdAt: '2026-05-14T09:20:00.000Z',
            updatedAt: '2026-05-14T09:20:00.000Z',
          },
          {
            id: 'deleted-segmented',
            date: '2026-05-14',
            originDate: '2026-05-14',
            timeBlock: 'day',
            timeBlockSource: 'default_day',
            sortOrder: 4,
            source: 'manual_temporary',
            title: '已删除分次事项',
            isNecessary: false,
            requiresPreparation: false,
            preparationNotes: '',
            isSegmented: true,
            progressState: 'in_progress',
            progressPercent: 40,
            status: 'deleted',
            createdAt: '2026-05-14T09:30:00.000Z',
            updatedAt: '2026-05-14T11:00:00.000Z',
            deletedAt: '2026-05-14T11:00:00.000Z',
          },
        ],
        segmentedProgressLogs: [
          {
            date: '2026-05-14',
            itemId: 'segmented-overdue-pending',
            titleSnapshot: '未完成分次必要事项',
            isNecessary: true,
            fromProgress: 30,
            toProgress: 50,
          },
        ],
      },
      '2026-05-14',
    )

    expect(entry.snapshotItems).toEqual([
      expect.objectContaining({
        id: 'completed-overdue',
        status: 'completed',
        time: '09:20',
        deadlineStatus: 'overdue',
      }),
      expect.objectContaining({
        id: 'picked-completed',
        status: 'completed',
        time: '16:30',
        isPicked: true,
      }),
      expect.objectContaining({
        id: 'segmented-overdue-pending',
        status: 'pending',
        progressText: '已推进 30%→50%',
        deadlineStatus: 'overdue',
      }),
      expect.objectContaining({
        id: 'segmented-pending',
        status: 'pending',
        progressText: '当前进度 10%',
      }),
      expect.objectContaining({
        id: 'plain-pending',
        status: 'pending',
        deadlineDate: '2026-05-16',
        deadlineStatus: 'normal',
      }),
      expect.objectContaining({
        id: 'deleted-segmented',
        status: 'deleted',
        isSegmented: true,
      }),
    ])
  })

  it('refreshes an existing logbook snapshot after segmented completion is rolled back', () => {
    const appData = {
      ...mockSeedAppData,
      dayPlanItems: [
        {
          id: 'segmented-rollback',
          date: '2026-05-14',
          originDate: '2026-05-14',
          timeBlock: 'day',
          timeBlockSource: 'default_day',
          sortOrder: 1,
          source: 'manual_temporary',
          title: '回退后的分次事项',
          isNecessary: false,
          requiresPreparation: false,
          preparationNotes: '',
          isSegmented: true,
          progressState: 'in_progress',
          progressPercent: 90,
          status: 'pending',
          createdAt: '2026-05-14T09:00:00.000Z',
          updatedAt: '2026-05-15T08:00:00.000Z',
        },
      ],
      segmentedProgressLogs: [
        {
          date: '2026-05-14',
          itemId: 'segmented-rollback',
          titleSnapshot: '回退后的分次事项',
          isNecessary: false,
          fromProgress: 20,
          toProgress: 90,
        },
      ],
      logbookEntries: [
        {
          date: '2026-05-14',
          snapshotItems: [
            {
              id: 'segmented-rollback',
              status: 'completed',
              titleSnapshot: '回退后的分次事项',
              time: '23:55',
              isNecessary: false,
              isPicked: false,
              isSegmented: true,
              deadlineStatus: 'none',
            },
          ],
          remark: '保留这句备注',
          generatedAt: '2026-05-15T00:05:00.000Z',
        },
      ],
    }

    const refreshed = refreshExistingLogbookEntryForDate(appData, '2026-05-14')

    expect(refreshed.logbookEntries[0]).toEqual(
      expect.objectContaining({
        date: '2026-05-14',
        remark: '保留这句备注',
        generatedAt: '2026-05-15T00:05:00.000Z',
      }),
    )
    expect(refreshed.logbookEntries[0]?.snapshotItems).toEqual([
      expect.objectContaining({
        id: 'segmented-rollback',
        status: 'pending',
        progressText: '已推进 20%→90%',
      }),
    ])
  })

  it('renders unified markdown lines with tags and deadline details', () => {
    const markdown = buildLogbookMarkdown({
      date: '2026-05-14',
      snapshotItems: [
        {
          id: 'completed-overdue',
          status: 'completed',
          titleSnapshot: '逾期完成必要事项',
          time: '10:30',
          isNecessary: true,
          isPicked: false,
          isSegmented: false,
          deadlineDate: '2026-05-13',
          deadlineStatus: 'overdue',
        },
        {
          id: 'pending-segmented',
          status: 'pending',
          titleSnapshot: '未完成分次必要事项',
          isNecessary: true,
          isPicked: false,
          isSegmented: true,
          progressText: '已推进 30%→50%',
          deadlineDate: '2026-05-23',
          deadlineStatus: 'normal',
        },
        {
          id: 'deleted-picked',
          status: 'deleted',
          titleSnapshot: '已删除拔草事项',
          isNecessary: false,
          isPicked: true,
          isSegmented: false,
          deadlineStatus: 'none',
        },
      ],
      remark: '补一句备注',
      generatedAt: '2026-05-15T00:00:00.000Z',
    })

    expect(markdown).toContain('## 260514')
    expect(markdown).toContain('### 当日快照')
    expect(markdown).toContain('- [x] 10:30 **逾期完成必要事项** [逾期]')
    expect(markdown).toContain('- [ ] **未完成分次必要事项** | 已推进 30%→50% | DDL 0523 [分次]')
    expect(markdown).toContain('- [x] ~~已删除拔草事项~~ [拔草]')
    expect(markdown).toContain('### 备注')
    expect(markdown).toContain('补一句备注')
  })
})
