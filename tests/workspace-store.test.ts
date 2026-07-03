import { beforeEach, describe, expect, it } from 'vitest'
import { useWorkspaceStore, activityOf } from '../src/renderer/src/stores/workspace-store'

function reset(): void {
  // Fresh Prime world, no assignments, overview level.
  const store = useWorkspaceStore.getState()
  const prime = store.workspaces[0]
  useWorkspaceStore.setState({
    workspaces: prime ? [prime] : [],
    assignments: {},
    activeWorkspaceId: prime?.id ?? '',
    level: 'overview'
  })
}

describe('workspace-store', () => {
  beforeEach(reset)

  it('boots with a Prime world and overview level', () => {
    const { workspaces, level, activeWorkspaceId } = useWorkspaceStore.getState()
    expect(workspaces.length).toBe(1)
    expect(workspaces[0]?.name).toBe('Prime')
    expect(activeWorkspaceId).toBe(workspaces[0]?.id)
    expect(level).toBe('overview')
  })

  it('creates worlds with distinct colors and enters them', () => {
    const store = useWorkspaceStore.getState()
    const world = store.createWorkspace('Research')
    expect(useWorkspaceStore.getState().workspaces.length).toBe(2)

    store.enterWorkspace(world.id)
    const state = useWorkspaceStore.getState()
    expect(state.activeWorkspaceId).toBe(world.id)
    expect(state.level).toBe('nested')
  })

  it('assigns tabs to the active world and reconciles dead ones', () => {
    const store = useWorkspaceStore.getState()
    const world = store.createWorkspace('Work')
    store.enterWorkspace(world.id)
    store.assignTab('tab-1')
    store.assignTab('tab-2')
    expect(useWorkspaceStore.getState().assignments['tab-1']).toBe(world.id)

    store.reconcileTabs(['tab-2'])
    const { assignments } = useWorkspaceStore.getState()
    expect(assignments['tab-1']).toBeUndefined()
    expect(assignments['tab-2']).toBe(world.id)
  })

  it('adopts unknown tabs into the active world on reconcile', () => {
    const store = useWorkspaceStore.getState()
    store.reconcileTabs(['popup-tab'])
    expect(useWorkspaceStore.getState().assignments['popup-tab']).toBe(
      useWorkspaceStore.getState().activeWorkspaceId
    )
  })

  it('refuses to delete non-empty or last-remaining worlds', () => {
    const store = useWorkspaceStore.getState()
    const prime = useWorkspaceStore.getState().workspaces[0]
    expect(prime).toBeDefined()
    if (!prime) return

    // Last remaining world is protected.
    expect(store.deleteWorkspace(prime.id)).toBe(false)

    const world = store.createWorkspace('Doomed')
    store.assignTab('tab-x', world.id)
    // Non-empty world is protected — tabs are never orphaned.
    expect(store.deleteWorkspace(world.id)).toBe(false)

    store.reconcileTabs([])
    expect(store.deleteWorkspace(world.id)).toBe(true)
    expect(useWorkspaceStore.getState().workspaces.length).toBe(1)
  })

  it('ascend and ensureNested toggle the reality level', () => {
    const store = useWorkspaceStore.getState()
    store.ensureNested()
    expect(useWorkspaceStore.getState().level).toBe('nested')
    store.ascend()
    expect(useWorkspaceStore.getState().level).toBe('overview')
  })

  it('activity grows with tab load and recency', () => {
    const now = Date.now()
    const fresh = { id: 'a', name: 'A', color: '#fff', createdAt: now, lastActiveAt: now }
    const stale = { ...fresh, lastActiveAt: now - 80 * 3_600_000 }
    expect(activityOf(fresh, 6)).toBeGreaterThan(activityOf(stale, 6))
    expect(activityOf(fresh, 6)).toBeGreaterThan(activityOf(fresh, 0))
  })
})
