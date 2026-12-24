import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  orgUsers: [{ id: 3, name: 'Alex', email: 'a@example.com', phone: '01700000001', role: 'viewer', status: 'active' }],
  users: [{ id: 3, name: 'Alex', email: 'a@example.com', phone: '01700000001', role: 'viewer', status: 'active' }],
  roles: [],
  model_has_role: [],
  role_has_permission: [],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadUsers: vi.fn().mockResolvedValue([]),
  loadRoles: vi.fn().mockResolvedValue([]),
  updateUser: vi.fn().mockResolvedValue({}),
  deleteUser: vi.fn().mockResolvedValue({}),
  assignUserRole: vi.fn().mockResolvedValue({}),
  updateUserStatus: vi.fn().mockResolvedValue({}),
  createUser: vi.fn().mockResolvedValue({}),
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

beforeEach(() => {
  vi.clearAllMocks()
  window.confirm = vi.fn(() => true)
})

describe('UsersView edit and delete', () => {
  it('edits a user with the pinned fields', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'users.editUser').trigger('click')
    await flushPromises()

    const modal = wrapper.findAll('.modal')[0]
    const inputs = modal.findAll('input')
    await inputs[0].setValue('Alex Updated')
    await inputs[1].setValue('updated@example.com')
    await inputs[2].setValue('')
    await modal.findAll('button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.updateUser).toHaveBeenCalledWith(3, {
      name: 'Alex Updated', email: 'updated@example.com', phone: null,
    })
  })

  it('deletes a user after confirmation', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'users.deleteUser').trigger('click')
    await flushPromises()

    expect(window.confirm).toHaveBeenCalledWith('users.removeConfirm')
    expect(store.deleteUser).toHaveBeenCalledWith(3)
  })

  it('changes user status from the pinned enum', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()
    await wrapper.find('.drawer select').setValue('suspended')
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.updateUserStatus).toHaveBeenCalledWith(3, 'suspended')
  })
})
