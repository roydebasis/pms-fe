import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  rolesDetailed: [
    { id: 1, name: 'Admin', is_system: true, memberCount: 1, permissionIds: [1] },
    { id: 4, name: 'Manager', is_system: false, memberCount: 0, permissionIds: [1, 2] },
  ],
  permissions: [{ id: 1, name: 'properties.view' }, { id: 2, name: 'users.view' }],
  orgUsers: [],
  model_has_role: [],
  role_has_permission: [{ role_id: 1, permission_id: 1 }],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadRoles: vi.fn().mockResolvedValue([]),
  loadUsers: vi.fn().mockResolvedValue([]),
  toggleRolePermission: vi.fn().mockResolvedValue({}),
  deleteRole: vi.fn().mockResolvedValue({}),
  createRole: vi.fn().mockResolvedValue({}),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn() }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: RolesView } = await import('@/views/RolesView.vue')

function render() {
  return mount(RolesView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: { template: '<div />' },
        DetailDrawer: { template: '<div class="drawer"><slot /><slot name="footer" /></div>' },
        BaseModal: {
          props: ['open'],
          template: '<div class="modal" v-if="open"><slot /><slot name="footer" /></div>',
        },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  window.confirm = vi.fn(() => true)
})

describe('RolesView creation and deletion', () => {
  it('creates a role with selected permission names', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text() === 'roles.createRole').trigger('click')
    await flushPromises()

    const modal = wrapper.find('.modal')
    await modal.find('input:not([type="checkbox"])').setValue('Manager')
    const checks = modal.findAll('input[type="checkbox"]')
    await checks[0].setValue(true)
    await modal.findAll('button').find((b) => b.text() === 'roles.createRole').trigger('click')
    await flushPromises()

    expect(store.createRole).toHaveBeenCalledWith({
      name: 'Manager', permissions: ['properties.view'],
    })
  })

  it('deletes a custom role after confirmation', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('.role-card')[1].trigger('click')
    await flushPromises()
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'roles.deleteRole').trigger('click')
    await flushPromises()

    expect(window.confirm).toHaveBeenCalledWith('roles.removeConfirm')
    expect(store.deleteRole).toHaveBeenCalledWith(4)
  })

  it('hides deletion for system roles', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('.role-card')[0].trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.drawer button').some((b) => b.text() === 'roles.deleteRole')).toBe(false)
  })
})
