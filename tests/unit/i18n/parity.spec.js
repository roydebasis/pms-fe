import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import en from '@zoniq/shared/i18n/locales/en'
import bn from '@zoniq/shared/i18n/locales/bn'
import { ERROR_CODES } from '@zoniq/shared/api/errors'

const resolve = (messages, key) => key.split('.').reduce((node, part) => node?.[part], messages)

function flatten(messages, prefix = '') {
  return Object.entries(messages).flatMap(([key, value]) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? flatten(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  )
}

describe('locale parity', () => {
  it('has the same message keys in English and Bangla', () => {
    expect(flatten(en).sort()).toEqual(flatten(bn).sort())
  })

  it('translates every backend error_code in both locales', () => {
    for (const code of ERROR_CODES) {
      expect(en.errors[code]).toBeTypeOf('string')
      expect(bn.errors[code]).toBeTypeOf('string')
    }
  })

  it('has every statically referenced translation key', () => {
    const viewsDir = path.resolve(process.cwd(), 'apps/staff/src/views')
    const keys = new Set()
    for (const file of fs.readdirSync(viewsDir).filter((name) => name.endsWith('.vue'))) {
      const source = fs.readFileSync(path.join(viewsDir, file), 'utf8')
      for (const match of source.matchAll(/\bt\(\s*['"]([^'"]+)['"]\s*\)/g)) keys.add(match[1])
    }
    for (const key of keys) {
      expect(resolve(en, key), `${key} missing in en`).toBeTypeOf('string')
      expect(resolve(bn, key), `${key} missing in bn`).toBeTypeOf('string')
    }
  })

  it('translates every pinned status enum value in both locales', () => {
    const specs = ['staff', 'renter', 'platform']
    const statuses = new Set()
    const visit = (node, key = '') => {
      if (!node || typeof node !== 'object') return
      if (Array.isArray(node)) return node.forEach((item) => visit(item, key))
      if (Array.isArray(node.enum) && /status/i.test(key) && node.enum.every((v) => typeof v === 'string')) {
        node.enum.forEach((v) => statuses.add(v))
      }
      for (const [childKey, child] of Object.entries(node)) visit(child, childKey)
    }
    for (const name of specs) {
      const spec = JSON.parse(fs.readFileSync(
        path.resolve(process.cwd(), `docs/api/openapi/${name}.json`), 'utf8',
      ))
      visit(spec.components?.schemas)
    }
    // Invitation/resource status values visible in status.* badges and filters.
    for (const status of ['not_invited', 'pending', 'accepted', 'declined', 'expired', 'cancelled']) {
      statuses.add(status)
    }
    for (const status of statuses) {
      expect(en.status[status], `status.${status} missing in en`).toBeTypeOf('string')
      expect(bn.status[status], `status.${status} missing in bn`).toBeTypeOf('string')
    }
  })

  it('does not leave raw @ messages that break the vue-i18n compiler', () => {
    for (const messages of [en, bn]) {
      for (const key of flatten(messages)) {
        const value = resolve(messages, key)
        if (typeof value === 'string') {
          expect(value.replace(/\{'@'\}/g, ''), key).not.toContain('@')
        }
      }
    }
  })
})
