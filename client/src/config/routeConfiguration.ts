import { lazy } from 'react';
import { Role } from '../types/auth';
import { PAGES } from './routesConfig';

const SuperAdminDash = lazy(() => import('../pages/superAdmin/SuperAdminDash').then(m => ({ default: m.SuperAdminDash })));
const SuperAdminOrgDetailsPage = lazy(() => import('../pages/superAdmin/OrgDetailsPage').then(m => ({ default: m.SuperAdminOrgDetailsPage })));
const SuperAdminOrgInvitation = lazy(() => import('../pages/superAdmin/OrgInvitation').then(m => ({ default: m.SuperAdminOrgInvitation })));

const OrgAdminDash = lazy(() => import('../pages/orgAdmin/OrgAdminDash').then(m => ({ default: m.OrgAdminDash })));
const OrgAdminUnitDetailsPage = lazy(() => import('../pages/orgAdmin/OrgAdminUnitDetailsPage').then(m => ({ default: m.OrgAdminUnitDetailsPage })));
const OrgStaffDash = lazy(() => import('../pages/orgStaff/OrgStaffDash').then(m => ({ default: m.OrgStaffDash })));

const UnitOpDash = lazy(() => import('../pages/unitOperator/UnitOperatorDash').then(m => ({ default: m.UnitOpDash })));
const LogsPage = lazy(() => import('../pages/unitOperator/LogListPage').then(m => ({ default: m.LogsPage })));
const NewLogPage = lazy(() => import('../pages/unitOperator/NewLogPage').then(m => ({ default: m.NewLogPage })));
const LogDetailsPage = lazy(() => import('../pages/unitOperator/LogDetailsPage').then(m => ({ default: m.LogDetailsPage })));
const CustomReportPage = lazy(() => import('../pages/unitOperator/CustomReportPage').then(m => ({ default: m.CustomReportPage })));
const SettingsPage = lazy(() => import('../pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const SessionSettingsPage = lazy(() => import('../pages/unitOperator/SessionSettingsPage').then(m => ({ default: m.SessionSettingsPage })));
const ProfilePage = lazy(() => import('../pages/ProfilePage').then(m => ({ default: m.ProfilePage })));

const allRoles = [Role.SUPER_ADMIN, Role.ORG_ADMIN, Role.ORG_STAFF, Role.UNIT_OPERATOR];

export const routeConfiguration = [
  { path: PAGES.ADMIN_DASHBOARD, component: SuperAdminDash, allowedRoles: [Role.SUPER_ADMIN] },
  { path: PAGES.ADMIN_ORG_DETAILS, component: SuperAdminOrgDetailsPage, allowedRoles: [Role.SUPER_ADMIN] },
  { path: PAGES.SUPER_ADMIN_INVITE, component: SuperAdminOrgInvitation, allowedRoles: [Role.SUPER_ADMIN] },
  { path: PAGES.ORG_DASHBOARD, component: OrgAdminDash, allowedRoles: [Role.ORG_ADMIN] },
  { path: PAGES.ORG_UNIT_DETAILS, component: OrgAdminUnitDetailsPage, allowedRoles: [Role.ORG_ADMIN] },
  { path: PAGES.STAFF_DASHBOARD, component: OrgStaffDash, allowedRoles: [Role.ORG_STAFF] },
  { path: PAGES.UNIT_DASHBOARD, component: UnitOpDash, allowedRoles: [Role.UNIT_OPERATOR] },
  { path: PAGES.NEW_LOG_DATA, component: NewLogPage, allowedRoles: [Role.UNIT_OPERATOR] },
  { path: PAGES.EDIT_LOG_DATA, component: NewLogPage, allowedRoles: [Role.UNIT_OPERATOR, Role.ORG_ADMIN] },
  { path: PAGES.LOG_DATA_REPORT, component: LogDetailsPage, allowedRoles: [Role.UNIT_OPERATOR, Role.ORG_ADMIN, Role.ORG_STAFF] },
  { path: PAGES.CUSTOM_REPORT, component: CustomReportPage, allowedRoles: [Role.UNIT_OPERATOR, Role.ORG_ADMIN, Role.ORG_STAFF] },
  { path: PAGES.LOGS_LIST, component: LogsPage, allowedRoles: [Role.UNIT_OPERATOR, Role.ORG_ADMIN, Role.ORG_STAFF] },
  { path: PAGES.ORG_UNIT_SETTINGS, component: SessionSettingsPage, allowedRoles: [Role.ORG_ADMIN] },
  { path: PAGES.UNIT_SETTINGS, component: SessionSettingsPage, allowedRoles: [Role.UNIT_OPERATOR, Role.ORG_ADMIN] },
  { path: PAGES.SETTINGS, component: SettingsPage, allowedRoles: allRoles },
  { path: PAGES.PROFILE, component: ProfilePage, allowedRoles: allRoles },
];
