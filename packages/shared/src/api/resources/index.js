import {
  createPlatformAuthResource,
  createRenterAuthResource,
  createStaffAuthResource,
} from './auth'
import { createAuditEventsResource } from './auditEvents'
import {
  createPlatformAvatarsResource,
  createRenterAvatarsResource,
  createStaffAvatarsResource,
} from './avatars'
import { createDashboardResource, createRenterDashboardResource } from './dashboard'
import { createRenterDocumentsResource, createStaffDocumentsResource } from './documents'
import { createExpensesResource } from './expenses'
import { createIdentityDocumentsResource } from './identityDocuments'
import { createRenterInvitationsResource, createStaffInvitationsResource } from './invitations'
import { createLeasesResource } from './leases'
import {
  createRenterMaintenanceResource,
  createStaffMaintenanceResource,
} from './maintenance'
import { createNotificationsResource } from './notifications'
import {
  createPlatformOrganizationsResource,
  createStaffOrganizationsResource,
} from './organizations'
import { createPaymentMethodsResource } from './paymentMethods'
import { createPersonalAccessTokensResource } from './personalAccessTokens'
import { createRenterPreferencesResource, createStaffPreferencesResource } from './preferences'
import { createRenterPaymentsResource, createStaffPaymentsResource } from './payments'
import { createRenterLeasesResource } from './renterLeases'
import { createPlatformResource } from './platform'
import { createPropertiesResource } from './properties'
import { createProposalsResource } from './proposals'
import { createReportsResource } from './reports'
import { createRentChargesResource } from './rentCharges'
import { createRolesResource } from './roles'
import { createTenantsResource } from './tenants'
import { createUnitsResource } from './units'
import { createUsersResource } from './users'

// Only surfaces that actually own a path get that resource. A renter token can
// never be used to reach a staff-only path, and vice versa.
export function createStaffResources(api) {
  return {
    auth: createStaffAuthResource(api),
    dashboard: createDashboardResource(api),
    organizations: createStaffOrganizationsResource(api),
    properties: createPropertiesResource(api),
    units: createUnitsResource(api),
    leases: createLeasesResource(api),
    tenants: createTenantsResource(api),
    rentCharges: createRentChargesResource(api),
    payments: createStaffPaymentsResource(api),
    proposals: createProposalsResource(api),
    maintenance: createStaffMaintenanceResource(api),
    users: createUsersResource(api),
    roles: createRolesResource(api),
    notifications: createNotificationsResource(api),
    documents: createStaffDocumentsResource(api),
    identityDocuments: createIdentityDocumentsResource(api),
    avatars: createStaffAvatarsResource(api),
    expenses: createExpensesResource(api),
    reports: createReportsResource(api),
    auditEvents: createAuditEventsResource(api),
    paymentMethods: createPaymentMethodsResource(api),
    invitations: createStaffInvitationsResource(api),
    personalAccessTokens: createPersonalAccessTokensResource(api),
    preferences: createStaffPreferencesResource(api),
  }
}

export function createRenterResources(api) {
  return {
    auth: createRenterAuthResource(api),
    dashboard: createRenterDashboardResource(api),
    leases: createRenterLeasesResource(api),
    invitations: createRenterInvitationsResource(api),
    payments: createRenterPaymentsResource(api),
    maintenance: createRenterMaintenanceResource(api),
    notifications: createNotificationsResource(api),
    documents: createRenterDocumentsResource(api),
    avatars: createRenterAvatarsResource(api),
    auditEvents: createAuditEventsResource(api),
    paymentMethods: createPaymentMethodsResource(api),
    preferences: createRenterPreferencesResource(api),
  }
}

export function createPlatformResources(api) {
  return {
    auth: createPlatformAuthResource(api),
    organizations: createPlatformOrganizationsResource(api),
    avatars: createPlatformAvatarsResource(api),
    platform: createPlatformResource(api),
  }
}
