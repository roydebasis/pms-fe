import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'

const store = reactive({
  orgUsers: [{ id: 3, name: 'Alex', email: 'alex@example.com', role: 'viewer', status: 'active' }],
  users: [{ id: 3, name: 'Alex', email: 'alex@example.com', role: 'viewer', status: 'active' }],
  roles: [{ id: 7, name: 'Admin' }, { id: 8, name: 'Viewer' }],
  model_has_role: [],
  role_has_permission: [],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadUsers: vi.fn().mockResolvedValue([]),
  loadRoles: vi.fn().mockResolvedValue([]),
  assignUserRole: vi.fn().mockResolvedValue({}),
  createUser: vi.fn().mockResolvedValue({}),
})

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn() }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: UsersView } = await import('@/views/UsersView.vue')

function render() {
  return mount(UsersView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: { template: '<div />' },
        StatusBadge: { template: '<div />' },
        DetailDrawer: { template: '<div class="drawer"><slot /><slot name="footer" /></div>' },
        BaseModal: {
          props: ['open'],
          template: '<div class="modal" v-if="open"><slot /><slot name="footer" /></div>',
        },
      },
    },
  })
}

beforeEach(() => vi.clearAllMocks())

describe('UsersView role assignment', () => {
  it('opens a role modal from the drawer and posts the selected role id', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()

    await wrapper.findAll('button').find((b) => b.text() === 'users.changeRole').trigger('click')
    await flushPromises()

    const modal = wrapper.findAll('.modal')[0]
    const select = modal.find('select')
    expect(select.element.value).toBe('7')
    await select.setValue('8')
    await modal.findAll('button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.assignUserRole).toHaveBeenCalledWith(3, 8)
  })
})
