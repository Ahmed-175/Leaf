/* eslint-disable no-console */
const { _electron: electron } = require('playwright-core')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const artifacts = path.join(root, 'smoke-out')
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'leaf-smoke-'))
const dataFile = path.join(userData, 'leaf-data.json')

fs.mkdirSync(artifacts, { recursive: true })

function fail(message) {
  throw new Error(message)
}

async function main() {
  const consoleErrors = []
  const pageErrors = []

  console.log(`Leaf smoke test`)
  console.log(`- workspace: ${root}`)
  console.log(`- user data: ${userData}`)

  const app = await electron.launch({
    args: ['.'],
    cwd: root,
    env: {
      ...process.env,
      LEAF_USER_DATA: userData,
      NODE_ENV: 'production'
    },
    timeout: 30000
  })

  try {
    const page = await app.firstWindow({ timeout: 30000 })
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))

    await page.waitForSelector('[data-testid="new-node"]', { timeout: 30000 })
    await page.waitForTimeout(500)

    const shot = async (name) => {
      await page.screenshot({ path: path.join(artifacts, name), fullPage: false })
      console.log(`- screenshot ${name}`)
    }

    await shot('00-empty.png')

    // Create the first root node.
    await page.click('[data-testid="new-node"]')
    await page.fill('[data-testid="node-form-title"]', 'Launch Leaf')
    await page.locator('button[type="submit"]').click()
    await page.getByRole('heading', { name: 'Launch Leaf', exact: true }).waitFor()

    // Settings modal opens and closes.
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByRole('dialog').waitFor()
    await shot('01-settings.png')
    await page.getByRole('button', { name: 'Done', exact: true }).click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })

    // Add and open an atomic child.
    await page.getByRole('button', { name: 'Add child', exact: true }).first().click()
    await page.fill('[data-testid="node-form-title"]', 'Draft the outline')
    await page.locator('button[type="submit"]').click()
    await page.getByRole('heading', { name: 'Draft the outline', exact: true }).waitFor()

    // Notes are saved and rendered.
    await page.getByRole('button', { name: 'Add notes', exact: true }).first().click()
    const editor = page.locator('[contenteditable="true"]')
    await editor.waitFor()
    await editor.fill('Outline the launch plan and the first milestones.')
    await page.getByRole('button', { name: 'Save notes', exact: true }).click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await page.getByText('Outline the launch plan', { exact: false }).waitFor()

    // Record a short stopwatch session.
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    await page.getByRole('timer').waitFor()
    await page.waitForTimeout(1400)
    await page.getByRole('button', { name: 'Stop', exact: true }).click()
    await page.getByText('Recent sessions', { exact: true }).waitFor()

    // Complete the atomic node.
    await page.getByRole('button', { name: 'Mark complete', exact: true }).click()
    await page.getByRole('button', { name: 'Mark incomplete', exact: true }).waitFor()
    await shot('02-focused-light.png')

    // Inbox: quick capture, edit, complete, and organize into the hierarchy.
    await page.locator('[data-testid="inbox-open"]').click()
    await page.getByRole('dialog').filter({ hasText: 'Quick capture' }).waitFor()
    await page.fill('[data-testid="inbox-capture"]', 'Buy graph paper')
    await page.click('[data-testid="inbox-add"]')
    const inboxItem = page.locator('[data-inbox-item]').filter({ hasText: 'Buy graph paper' })
    await inboxItem.waitFor()
    await shot('02b-inbox.png')

    await inboxItem.getByRole('button', { name: 'Mark complete', exact: true }).click()
    await inboxItem.getByRole('button', { name: 'Mark incomplete', exact: true }).waitFor()

    await inboxItem.locator('[data-testid="inbox-item-title"]').click()
    await page.fill('[data-testid="inbox-item-description"]', 'For the planning wall.')
    await page.getByRole('button', { name: 'Save changes', exact: true }).click()
    await page.getByTestId('inbox-item-description').waitFor({ state: 'detached' })

    await inboxItem.locator('[data-testid="inbox-organize"]').click()
    await page.locator('[data-testid="organize-search"]').waitFor()
    await shot('02c-organize.png')
    await page
      .locator('[data-destination-id]')
      .filter({ hasText: 'Launch Leaf' })
      .click()
    await page.click('[data-testid="organize-confirm"]')
    await page.getByText('Your inbox is clear.', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Done', exact: true }).click()

    // The organized item now lives in the workspace hierarchy.
    await page.locator('header button').first().click()
    await page.locator('[data-node-id]').filter({ hasText: 'Launch Leaf' }).click()
    await page.getByText('Buy graph paper', { exact: true }).waitFor()

    // Dark theme.
    await page.getByRole('button', { name: 'Toggle theme', exact: true }).click()
    await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
    await shot('03-focused-dark.png')

    // English graph.
    await page.locator('header nav button').nth(1).click()
    await page.waitForSelector('[data-testid="graph-svg"]')
    await page.waitForTimeout(500)
    await shot('04-graph-english.png')

    await page
      .locator('[data-graph-node]')
      .filter({ hasText: 'Draft the outline' })
      .click()
    const inspector = page.locator('aside')
    await inspector.waitFor()
    await inspector.getByText('Draft the outline', { exact: true }).waitFor()
    await shot('04b-graph-selected.png')

    // Arabic RTL graph and workspace.
    await page.getByRole('button', { name: 'Switch language', exact: true }).click()
    await page.waitForFunction(() => document.documentElement.dir === 'rtl')
    await page.waitForTimeout(400)
    await shot('05-graph-arabic-rtl.png')

    await page.locator('header button').first().click()
    await page.waitForSelector('[data-testid="new-node"]')
    await page.waitForTimeout(300)
    await shot('06-workspace-arabic-rtl.png')

    // Back to the light theme while staying in Arabic.
    await page.getByRole('button', { name: 'تبديل السمة', exact: true }).click()
    await page.waitForFunction(() => !document.documentElement.classList.contains('dark'))
    await shot('07-workspace-arabic-light.png')

    // Let the debounced save settle, then inspect the real data file.
    await page.waitForTimeout(1400)
    if (!fs.existsSync(dataFile)) fail(`Expected persistent data at ${dataFile}`)
    const saved = JSON.parse(fs.readFileSync(dataFile, 'utf8'))

    const roots = saved.rootIds || []
    if (roots.length !== 1) fail(`Expected 1 root node, found ${roots.length}`)
    const rootNode = saved.nodes[roots[0]]
    if (!rootNode || rootNode.title !== 'Launch Leaf') fail('Root node was not persisted correctly.')
    const children = rootNode.childIds.map((id) => saved.nodes[id]).filter(Boolean)
    if (children.length !== 2) fail(`Expected 2 child nodes, found ${children.length}`)
    const child = children.find((node) => node.title === 'Draft the outline')
    if (!child) fail('Child node was not persisted correctly.')
    if (!child.description.includes('Outline the launch plan')) {
      fail('Node notes were not persisted correctly.')
    }
    if (!child.completed || !child.completedAt) fail('Completion state was not persisted.')
    if (!Array.isArray(child.sessions) || child.sessions.length !== 1) {
      fail(`Expected 1 recorded session, found ${child.sessions ? child.sessions.length : 'none'}`)
    }
    if (!(child.sessions[0].durationMs > 0)) fail('Recorded session has no duration.')

    const organized = children.find((node) => node.title === 'Buy graph paper')
    if (!organized) fail('The organized inbox item was not moved into the hierarchy.')
    if (!organized.completed || !organized.completedAt) {
      fail('Inbox completion state was not preserved when organizing.')
    }
    if (!organized.description.includes('planning wall')) {
      fail('Inbox description was not preserved when organizing.')
    }
    if (!Array.isArray(saved.inboxIds) || saved.inboxIds.length !== 0) {
      fail('Organized inbox item still exists in the inbox.')
    }

    if (saved.settings.language !== 'ar') fail('Arabic language setting was not persisted.')
    if (saved.settings.theme !== 'light') fail('Theme setting was not persisted.')
    if (saved.activeTimer !== null) fail('Stopwatch should not still be active.')

    await page.waitForTimeout(200)
    await app.close()

    // Re-read after closing to confirm the final synchronous flush is valid JSON.
    const afterClose = JSON.parse(fs.readFileSync(dataFile, 'utf8'))
    if (!afterClose.nodes[child.id]) fail('Data was lost after closing the app.')

    if (pageErrors.length > 0) fail(`Renderer errors:\n${pageErrors.join('\n')}`)
    if (consoleErrors.length > 0) fail(`Console errors:\n${consoleErrors.join('\n')}`)

    console.log(`\nSmoke test passed.`)
    console.log(`- nodes: ${Object.keys(saved.nodes).length}`)
    console.log(`- sessions: ${child.sessions.length}`)
    console.log(`- artifacts: ${artifacts}`)
  } finally {
    if (app) {
      try {
        await app.close()
      } catch {
        // Already closed.
      }
    }
  }
}

main().catch((error) => {
  console.error(`\nSmoke test failed: ${error.message}`)
  process.exitCode = 1
})
