import { describe, expect, it } from 'vitest'
import {
  platformApi,
  platformResources,
  renterApi,
  renterResources,
  staffApi,
  staffResources,
} from '@zoniq/shared/api'

describe('surface clients and resources', () => {
  it('exports one client and one resource bundle per authenticated surface', () => {
    expect(staffApi).toBeDefined()
    expect(renterApi).toBeDefined()
    expect(platformApi).toBeDefined()
    expect(Object.keys(staffResources)).toContain('dashboard')
    expect(Object.keys(renterResources)).toContain('dashboard')
    expect(Object.keys(platformResources)).toContain('platform')
  })
})
