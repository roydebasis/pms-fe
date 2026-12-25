import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const read = (...parts) => fs.readFileSync(path.resolve(root, ...parts), 'utf8')

describe('responsive layout rules', () => {
  const main = read('packages/shared/src/styles/main.css')

  it('contains wide tables so scrollbars stay inside .table-wrap', () => {
    expect(main).toMatch(/\.table-wrap\s*\{[^}]*overflow-x:\s*auto/i)
    expect(main).toMatch(/\.table-wrap\s*\{[^}]*contain:\s*paint/i)
  })

  it('stacks page headers and filter grids on narrow viewports', () => {
    const narrow = main.match(/@media\s*\(max-width:\s*640px\)\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
    expect(narrow).toMatch(/\.page-header\s*\{[^}]*flex-direction:\s*column/s)
    expect(narrow).toMatch(/\.filter-grid\s*\{[^}]*grid-template-columns:\s*1fr/s)
  })

  it('wraps every data table in a scrolling container', () => {
    const viewsDir = path.resolve(root, 'apps')
    const files = []
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (entry.name.endsWith('.vue')) files.push(full)
      }
    }
    walk(viewsDir)
    for (const file of files) {
      const source = fs.readFileSync(file, 'utf8')
      for (const match of source.matchAll(/<table\b/g)) {
        const context = source.slice(Math.max(0, match.index - 240), match.index)
        expect(context, `${path.relative(root, file)} table needs .table-wrap`).toContain('table-wrap')
      }
    }
  })

  it('clamps staff dropdowns inside narrow viewports', () => {
    const topbar = read('apps/staff/src/components/AppTopbar.vue')
    expect(topbar).toMatch(/\.dropdown\s*\{\s*max-width:\s*calc\(100vw/)
  })
})
