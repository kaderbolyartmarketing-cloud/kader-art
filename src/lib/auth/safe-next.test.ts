import { describe, expect, it } from 'vitest'
import { safeAdminPath } from './safe-next'

describe('safeAdminPath', () => {
  it('defaults empty values to the dashboard', () => {
    expect(safeAdminPath(null)).toBe('/admin')
    expect(safeAdminPath('')).toBe('/admin')
    expect(safeAdminPath('   ')).toBe('/admin')
  })

  it('keeps admin paths', () => {
    expect(safeAdminPath('/admin')).toBe('/admin')
    expect(safeAdminPath('/admin/orders')).toBe('/admin/orders')
    expect(safeAdminPath('/admin/analytics/sales?tab=1')).toBe('/admin/analytics/sales?tab=1')
  })

  it('rejects off-site and non-admin targets', () => {
    expect(safeAdminPath('https://evil.example/admin')).toBe('/admin')
    expect(safeAdminPath('//evil.example/admin')).toBe('/admin')
    expect(safeAdminPath('/checkout')).toBe('/admin')
    expect(safeAdminPath('/admin/login?redirectTo=/admin')).toBe('/admin')
  })
})
