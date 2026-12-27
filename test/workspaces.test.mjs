import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentWorkspaceSources, resolveCallerWorkspace } from '../lib/workspaces.js'

/**
 * Fake DSH 0.4 workspace registry: workspaces name their default environment
 * instead of carrying a directory, and the environment store resolves the
 * main directory of each environment id.
 */
const makeContext = () => {
  const directories = new Map([
    ['env-a', '/work/project'],
    ['env-b', '/work/project/packages/nested'],
  ])
  return {
    workspaceRegistry: {
      list: () => [
        { id: 'ws-a', title: 'project', defaultEnvironmentId: 'env-a', sessionIds: [] },
        { id: 'ws-b', title: 'nested', defaultEnvironmentId: 'env-b', sessionIds: [] },
      ],
      environments: {
        mainDirectory: (id) => {
          const dir = directories.get(id)
          if (dir === undefined) throw new Error(`unknown environment ${id}`)
          return dir
        },
      },
    },
  }
}

test('workspace sources read each workspace default environment main directory', () => {
  const sources = currentWorkspaceSources(makeContext())
  assert.deepEqual(sources.map(source => source.workspacePath), [
    '/work/project',
    '/work/project/packages/nested',
  ])
  assert.deepEqual(sources.map(source => source.dir), [
    '/work/project/.codex/agents',
    '/work/project/packages/nested/.codex/agents',
  ])
})

test('resolveCallerWorkspace picks the longest registered workspace by environment directory', async () => {
  const caller = await resolveCallerWorkspace(makeContext(), '/work/project/packages/nested/src')
  assert.equal(caller.workspace?.workspacePath, '/work/project/packages/nested')
})
