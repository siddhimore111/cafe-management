import React, { useEffect, useState } from 'react';
import {
  Activity,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  UserCheck,
  UserX,
  Edit2,
  Users,
  Search,
} from 'lucide-react';
import { superAdminApi } from '../../../services/superAdminApi';
import { useSuperAdminLiveSync } from '../../../services/superAdminSync';
import {
  SaModal,
  SaPagination,
  SaStatusBadge,
  saCardStyle,
  saInputStyle,
  saPrimaryBtn,
  saSecondaryBtn,
} from '../components/SuperAdminUI';

interface UserSummary {
  id: number;
  username: string;
  fullName?: string;
  email?: string;
  phone?: string;
  role: string;
  userScope?: string;
  businessId?: number | null;
  businessName?: string | null;
  branchId?: number | null;
  branchName?: string | null;
  active: boolean;
  twoFactorEnabled?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string | null;
}

interface RoleDto {
  id: number;
  code: string;
  name: string;
  scope: string;
  description?: string;
  isSystem?: boolean;
  permissions: string[];
}

interface BusinessOption {
  id: number;
  businessName: string;
}

interface BranchOption {
  id: number;
  branchName: string;
  businessId: number;
}

interface ModuleItem {
  id: number;
  moduleCode: string;
  moduleName: string;
  active: boolean;
}

const ALL_PERM_CODES = ['VIEW', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT', 'MANAGE'];

const ROLE_OPTIONS = [
  'SUPER_ADMIN',
  'PLATFORM_ADMIN',
  'PLATFORM_SUPPORT',
  'PLATFORM_FINANCE',
  'PLATFORM_ANALYST',
  'BUSINESS_OWNER',
  'BUSINESS_ADMIN',
  'BRANCH_ADMIN',
  'MANAGER',
  'STAFF',
];

export const UsersRolesPage: React.FC = () => {
  const [tab, setTab] = useState<'platform' | 'tenants' | 'rbac'>('platform');
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [allUsersForCounts, setAllUsersForCounts] = useState<UserSummary[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [businesses, setBusinesses] = useState<BusinessOption[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [modules, setModules] = useState<ModuleItem[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters & pagination
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [businessFilter, setBusinessFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Create / Edit User modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserSummary | null>(null);
  const [userForm, setUserForm] = useState({
    username: '',
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'STAFF',
    userScope: 'BRANCH',
    businessId: '',
    branchId: '',
    active: true,
  });

  // Reset Password modal
  const [pwdModalUser, setPwdModalUser] = useState<UserSummary | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Activity & Sessions modal
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityData, setActivityData] = useState<{
    user: UserSummary;
    sessions: any[];
    auditActivities: any[];
  } | null>(null);

  // Per-user Module Permissions modal
  const [permModalUser, setPermModalUser] = useState<UserSummary | null>(null);
  const [userModuleMap, setUserModuleMap] = useState<Record<number, { active: boolean; perms: string[] }>>({});
  const [savingAction, setSavingAction] = useState(false);

  // Roles local edits
  const [rolePermEdits, setRolePermEdits] = useState<Record<number, string[]>>({});

  const flashSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  const loadLookups = async () => {
    try {
      const [bizRes, brRes, prodRes, rolesRes] = await Promise.all([
        superAdminApi.get('/superadmin/businesses', { params: { page: 0, size: 200 } }),
        superAdminApi.get('/superadmin/branches', { params: { page: 0, size: 300 } }),
        superAdminApi.get('/superadmin/products'),
        superAdminApi.get('/superadmin/roles'),
      ]);
      setBusinesses(bizRes.data?.data?.content || []);
      setBranches(brRes.data?.data?.content || []);
      const products = prodRes.data?.data || [];
      if (products.length > 0 && products[0].modules) {
        setModules(products[0].modules);
      }
      const fetchedRoles: RoleDto[] = rolesRes.data?.data || [];
      setRoles(fetchedRoles);
      const edits: Record<number, string[]> = {};
      fetchedRoles.forEach((r) => {
        edits[r.id] = [...(r.permissions || [])];
      });
      setRolePermEdits(edits);
    } catch {
      // Non-fatal lookup error handled on main fetch
    }
  };

  const fetchUsers = async (targetPage = page, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const params: any = { page: targetPage, size: 50 };
      if (search.trim()) params.search = search.trim();
      if (scopeFilter) params.userScope = scopeFilter;
      if (roleFilter) params.role = roleFilter;
      if (businessFilter) params.businessId = Number(businessFilter);
      if (activeFilter !== '') params.active = activeFilter === 'true';

      const [res, allRes] = await Promise.all([
        superAdminApi.get('/superadmin/users', { params }),
        superAdminApi.get('/superadmin/users', { params: { page: 0, size: 500 } }).catch(() => null),
      ]);
      const pg = res.data?.data;
      setUsers(pg?.content || []);
      setTotalPages(pg?.totalPages ?? 1);
      setTotalElements(pg?.totalElements ?? 0);
      setPage(pg?.number ?? targetPage);
      if (allRes) setAllUsersForCounts(allRes.data?.data?.content || []);
    } catch (err: any) {
      if (!silent) setError(err?.response?.data?.message || 'Failed to load users');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadLookups();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchUsers(0);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, scopeFilter, roleFilter, businessFilter, activeFilter]);

  useSuperAdminLiveSync(() => {
    void loadLookups();
    void fetchUsers(page, true);
  }, [page, search, scopeFilter, roleFilter, businessFilter, activeFilter]);

  const openCreateModal = () => {
    setEditingUser(null);
    const isPlatformTab = tab === 'platform';
    setUserForm({
      username: '',
      fullName: '',
      email: '',
      phone: '',
      password: '',
      role: isPlatformTab ? 'PLATFORM_ADMIN' : 'BUSINESS_OWNER',
      userScope: isPlatformTab ? 'PLATFORM' : 'BUSINESS',
      businessId: isPlatformTab ? '' : (businesses[0]?.id ? String(businesses[0].id) : ''),
      branchId: '',
      active: true,
    });
    setUserModalOpen(true);
  };

  const openEditModal = (u: UserSummary) => {
    setEditingUser(u);
    setUserForm({
      username: u.username,
      fullName: u.fullName || '',
      email: u.email || '',
      phone: u.phone || '',
      password: '',
      role: u.role,
      userScope: u.userScope || 'BRANCH',
      businessId: u.businessId ? String(u.businessId) : '',
      branchId: u.branchId ? String(u.branchId) : '',
      active: u.active,
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAction(true);
    setError('');
    try {
      const isPlatform = userForm.userScope === 'PLATFORM';
      const payload: any = {
        fullName: userForm.fullName,
        email: userForm.email || null,
        phone: userForm.phone || null,
        role: userForm.role,
        userScope: userForm.userScope,
        businessId: isPlatform || !userForm.businessId ? null : Number(userForm.businessId),
        branchId: isPlatform || !userForm.branchId ? null : Number(userForm.branchId),
        active: userForm.active,
      };
      if (editingUser) {
        await superAdminApi.put(`/superadmin/users/${editingUser.id}`, payload);
        flashSuccess('User updated successfully');
      } else {
        payload.username = userForm.username;
        payload.password = userForm.password;
        await superAdminApi.post('/superadmin/users', payload);
        flashSuccess('User created successfully');
      }
      setUserModalOpen(false);
      fetchUsers(page);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save user');
    } finally {
      setSavingAction(false);
    }
  };

  const handleToggleStatus = async (u: UserSummary) => {
    try {
      await superAdminApi.patch(`/superadmin/users/${u.id}/status`, null, {
        params: { active: !u.active },
      });
      flashSuccess(`User ${u.username} ${!u.active ? 'activated' : 'deactivated'}`);
      fetchUsers(page);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdModalUser) return;
    setSavingAction(true);
    try {
      await superAdminApi.post(`/superadmin/users/${pwdModalUser.id}/reset-password`, {
        newPassword,
      });
      flashSuccess(`Password reset for ${pwdModalUser.username}`);
      setPwdModalUser(null);
      setNewPassword('');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to reset password');
    } finally {
      setSavingAction(false);
    }
  };

  const openActivityModal = async (u: UserSummary) => {
    setActivityModalOpen(true);
    setActivityLoading(true);
    setActivityData(null);
    try {
      const res = await superAdminApi.get(`/superadmin/users/${u.id}/activity`);
      setActivityData(res.data?.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to fetch user activity');
      setActivityModalOpen(false);
    } finally {
      setActivityLoading(false);
    }
  };

  const handleRevokeSessions = async (userId: number) => {
    try {
      await superAdminApi.delete(`/superadmin/users/${userId}/sessions`);
      flashSuccess('All active user sessions revoked');
      const res = await superAdminApi.get(`/superadmin/users/${userId}/activity`);
      setActivityData(res.data?.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to revoke sessions');
    }
  };

  const openUserPermModal = async (u: UserSummary) => {
    if (!u.businessId) {
      setError('Module overrides apply to business/branch tenant users.');
      return;
    }
    setPermModalUser(u);
    try {
      const res = await superAdminApi.get(`/superadmin/permissions/user/${u.id}`);
      const existing: any[] = res.data?.data || [];
      const map: Record<number, { active: boolean; perms: string[] }> = {};
      modules.forEach((m) => {
        const match = existing.find((x) => x.moduleId === m.id);
        if (match) {
          map[m.id] = {
            active: !!match.active,
            perms: String(match.permissionsCsv || 'VIEW')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          };
        } else {
          map[m.id] = { active: true, perms: ['VIEW'] };
        }
      });
      setUserModuleMap(map);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load user module permissions');
      setPermModalUser(null);
    }
  };

  const handleSaveUserModulePerms = async () => {
    if (!permModalUser || !permModalUser.businessId) return;
    setSavingAction(true);
    try {
      const entries = Object.entries(userModuleMap).map(([modId, cfg]) => ({
        moduleId: Number(modId),
        permissionsCsv: cfg.perms.length > 0 ? cfg.perms.join(',') : 'VIEW',
        active: cfg.active,
      }));
      await superAdminApi.put(`/superadmin/permissions/user/${permModalUser.id}`, {
        businessId: permModalUser.businessId,
        branchId: permModalUser.branchId || null,
        entries,
      });
      flashSuccess(`Module permissions saved for ${permModalUser.username}`);
      setPermModalUser(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save user permissions');
    } finally {
      setSavingAction(false);
    }
  };

  const handleToggleRolePerm = (roleId: number, permCode: string) => {
    setRolePermEdits((prev) => {
      const cur = prev[roleId] || [];
      const next = cur.includes(permCode)
        ? cur.filter((p) => p !== permCode)
        : [...cur, permCode];
      return { ...prev, [roleId]: next };
    });
  };

  const handleSaveRolePerms = async (role: RoleDto) => {
    setSavingAction(true);
    setError('');
    try {
      await superAdminApi.put(`/superadmin/roles/${role.id}/permissions`, {
        permissions: rolePermEdits[role.id] || [],
      });
      flashSuccess(`Permissions updated for role ${role.name}`);
      loadLookups();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update role permissions (SUPER_ADMIN required)');
    } finally {
      setSavingAction(false);
    }
  };

  const filteredFormBranches = userForm.businessId
    ? branches.filter((b) => String(b.businessId) === userForm.businessId)
    : [];

  const isPlatformUser = (u: UserSummary) =>
    (u.userScope || '').toUpperCase() === 'PLATFORM' ||
    ['SUPER_ADMIN', 'PLATFORM_ADMIN', 'PLATFORM_SUPPORT', 'PLATFORM_FINANCE', 'PLATFORM_ANALYST'].includes((u.role || '').toUpperCase());

  const platformCount = allUsersForCounts.filter(isPlatformUser).length;
  const tenantCount = allUsersForCounts.filter((u) => !isPlatformUser(u)).length;

  const displayedUsers = users.filter((u) => {
    if (tab === 'platform') return isPlatformUser(u);
    if (tab === 'tenants') return !isPlatformUser(u);
    return true;
  });

  const formatLastActivity = (iso?: string | null) => {
    if (!iso) return 'Never';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Never';
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMin < 2) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffMin < 1440) return `${Math.floor(diffMin / 60)}h ago`;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getPermissionsScopeLabel = (u: UserSummary) => {
    const role = (u.role || '').toUpperCase();
    if (role === 'SUPER_ADMIN') return 'Full Super Admin Scope';
    if (isPlatformUser(u)) return `Platform ${role.replace('PLATFORM_', '')} Scope`;
    if (u.businessName && u.branchName) return `${u.businessName} • ${u.branchName}`;
    return u.businessName || 'Tenant Scope';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header matching reference */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>
            User &amp; Role Management
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            title="Refresh"
            aria-label="Refresh"
            style={{ ...saSecondaryBtn, padding: '9px 11px' }}
            onClick={() => { void loadLookups(); void fetchUsers(0); flashSuccess('Users & roles refreshed'); }}
          >
            <RefreshCw size={16} />
          </button>
          <button type="button" style={saPrimaryBtn} onClick={openCreateModal}>
            <Plus size={15} /> {tab === 'tenants' ? 'Create Tenant User' : 'Create Admin User'}
          </button>
        </div>
      </div>

      {/* 3 Section Tabs matching reference */}
      <div style={{ display: 'flex', gap: '20px', borderBottom: '1px solid #E2E8F0', flexWrap: 'wrap' }}>
        {[
          { key: 'platform' as const, label: `Platform Admins & Staff (${platformCount})`, icon: Shield },
          { key: 'tenants' as const, label: `Business Owners & Branches (${tenantCount})`, icon: Users },
          { key: 'rbac' as const, label: 'RBAC Permission Matrix', icon: KeyRound },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => { setTab(t.key); setPage(0); }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 4px',
                border: 'none',
                borderBottom: active ? '2px solid #4F46E5' : '2px solid transparent',
                background: 'transparent',
                color: active ? '#4F46E5' : '#64748B',
                fontSize: '14px',
                fontWeight: active ? 700 : 600,
                cursor: 'pointer',
                marginBottom: '-1px',
              }}
            >
              <Icon size={16} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C', fontSize: '14px' }}>
          {error}
        </div>
      )}
      {successMsg && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: '#ECFDF5', border: '1px solid #A7F3D0', color: '#047857', fontSize: '14px' }}>
          {successMsg}
        </div>
      )}

      {tab !== 'rbac' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Full-width Search Bar + Optional Filter Dropdowns for Tenants */}
          <div style={{ ...saCardStyle, padding: '12px 14px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 280px' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748B' }} />
              <input
                style={{ ...saInputStyle, paddingLeft: '38px' }}
                placeholder={
                  tab === 'platform'
                    ? 'Search platform users by username, full name, email, or role...'
                    : 'Search business owners & branch staff by name, username, email, or role...'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {tab === 'tenants' && (
              <>
                <select style={{ ...saInputStyle, width: '175px' }} value={businessFilter} onChange={(e) => setBusinessFilter(e.target.value)}>
                  <option value="">All Businesses</option>
                  {businesses.map((b) => (
                    <option key={b.id} value={String(b.id)}>{b.businessName}</option>
                  ))}
                </select>
                <select style={{ ...saInputStyle, width: '150px' }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                  <option value="">All Roles</option>
                  {ROLE_OPTIONS.filter((r) => !r.startsWith('PLATFORM_') && r !== 'SUPER_ADMIN').map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select style={{ ...saInputStyle, width: '130px' }} value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)}>
                  <option value="">Any Status</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </>
            )}
          </div>

          <div style={{ ...saCardStyle, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', textAlign: 'left', color: '#64748B', borderBottom: '1px solid #E2E8F0', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    <th style={{ padding: '13px 16px' }}>User Details</th>
                    <th style={{ padding: '13px 16px' }}>Assigned Role</th>
                    <th style={{ padding: '13px 16px' }}>Permissions Scope</th>
                    <th style={{ padding: '13px 16px' }}>Last Activity</th>
                    <th style={{ padding: '13px 16px' }}>Status</th>
                    <th style={{ padding: '13px 16px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>Loading users...</td>
                    </tr>
                  ) : displayedUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569' }}>No users match the active filters.</td>
                    </tr>
                  ) : (
                    displayedUsers.map((u) => {
                      const initial = (u.fullName || u.username || 'U').trim().charAt(0).toUpperCase();
                      return (
                        <tr key={u.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                          <td style={{ padding: '13px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div
                                style={{
                                  width: '36px',
                                  height: '36px',
                                  borderRadius: '999px',
                                  background: '#EEF2FF',
                                  color: '#4F46E5',
                                  fontWeight: 700,
                                  fontSize: '14px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                {initial}
                              </div>
                              <div>
                                <div style={{ fontWeight: 700, color: '#0F172A' }}>{u.fullName || u.username}</div>
                                <div style={{ fontSize: '13px', color: '#64748B', marginTop: '2px' }}>
                                  @{u.username} {u.email ? `• ${u.email}` : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '13px 16px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '4px 11px',
                                borderRadius: '999px',
                                fontSize: '12px',
                                fontWeight: 700,
                                background: '#EEF2FF',
                                color: '#4338CA',
                                border: '1px solid #C7D2FE',
                              }}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td style={{ padding: '13px 16px', color: '#334155', fontSize: '13.5px', fontWeight: 500 }}>
                            {getPermissionsScopeLabel(u)}
                          </td>
                          <td style={{ padding: '13px 16px', color: '#475569', fontSize: '13.5px' }}>
                            {formatLastActivity(u.lastLoginAt)}
                          </td>
                          <td style={{ padding: '13px 16px' }}>
                            <SaStatusBadge status={u.active ? 'ACTIVE' : 'INACTIVE'} />
                          </td>
                          <td style={{ padding: '13px 16px', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                              <button type="button" title="Edit User" style={saSecondaryBtn} onClick={() => openEditModal(u)}>
                                <Edit2 size={14} />
                              </button>
                              <button type="button" title="Reset Password" style={saSecondaryBtn} onClick={() => { setPwdModalUser(u); setNewPassword(''); }}>
                                <KeyRound size={14} />
                              </button>
                              <button type="button" title="Sessions & Activity" style={saSecondaryBtn} onClick={() => openActivityModal(u)}>
                                <Activity size={14} />
                              </button>
                              {u.businessId && (
                                <button type="button" title="Module Permissions" style={saSecondaryBtn} onClick={() => openUserPermModal(u)}>
                                  <Lock size={14} />
                                </button>
                              )}
                              <button
                                type="button"
                                title={u.active ? 'Deactivate' : 'Activate'}
                                style={saSecondaryBtn}
                                onClick={() => handleToggleStatus(u)}
                              >
                                {u.active ? <UserX size={14} color="#B91C1C" /> : <UserCheck size={14} color="#047857" />}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <SaPagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              onPageChange={(next) => fetchUsers(next)}
            />
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '14px' }}>
          {roles.map((r) => (
            <div key={r.id} style={{ ...saCardStyle, padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '17px', color: '#0F172A' }}>{r.name}</h3>
                    <span style={{ fontSize: '13.5px', padding: '3px 10px', borderRadius: '999px', background: '#EEF2FF', color: '#4338CA', fontWeight: 700 }}>
                      {r.code} • {r.scope}
                    </span>
                  </div>
                  <p style={{ margin: '5px 0 0', fontSize: '14px', color: '#475569' }}>{r.description}</p>
                </div>
                <button
                  type="button"
                  disabled={savingAction}
                  style={saPrimaryBtn}
                  onClick={() => handleSaveRolePerms(r)}
                >
                  Save Permissions
                </button>
              </div>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid #F1F5F9' }}>
                {ALL_PERM_CODES.map((code) => {
                  const checked = (rolePermEdits[r.id] || []).includes(code);
                  return (
                    <label key={code} style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '14px', fontWeight: 500, cursor: 'pointer', color: '#334155' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleRolePerm(r.id, code)}
                        style={{ width: '16px', height: '16px', accentColor: '#4F46E5', cursor: 'pointer' }}
                      />
                      <span>{code}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit User Modal */}
      <SaModal
        open={userModalOpen}
        title={editingUser ? `Edit User: ${editingUser.username}` : 'Create Platform or Tenant User'}
        onClose={() => setUserModalOpen(false)}
      >
        <form onSubmit={handleSaveUser} style={{ display: 'grid', gap: '12px' }}>
          {!editingUser && (
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Username *</label>
              <input
                required
                style={saInputStyle}
                value={userForm.username}
                onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
              />
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Full Name</label>
              <input
                style={saInputStyle}
                value={userForm.fullName}
                onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Phone</label>
              <input
                style={saInputStyle}
                value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Email</label>
            <input
              type="email"
              style={saInputStyle}
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            />
          </div>
          {!editingUser && (
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Initial Password *</label>
              <input
                required
                type="password"
                minLength={8}
                style={saInputStyle}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              />
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Role *</label>
              <select
                style={saInputStyle}
                value={userForm.role}
                onChange={(e) => {
                  const role = e.target.value;
                  const scope = role.startsWith('PLATFORM') || role === 'SUPER_ADMIN'
                    ? 'PLATFORM'
                    : role.startsWith('BUSINESS')
                      ? 'BUSINESS'
                      : 'BRANCH';
                  setUserForm({ ...userForm, role, userScope: scope });
                }}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>User Scope</label>
              <select
                style={saInputStyle}
                value={userForm.userScope}
                onChange={(e) => setUserForm({ ...userForm, userScope: e.target.value })}
              >
                <option value="PLATFORM">PLATFORM</option>
                <option value="BUSINESS">BUSINESS</option>
                <option value="BRANCH">BRANCH</option>
              </select>
            </div>
          </div>

          {userForm.userScope !== 'PLATFORM' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '10px' }}>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Business *</label>
                <select
                  required
                  style={saInputStyle}
                  value={userForm.businessId}
                  onChange={(e) => setUserForm({ ...userForm, businessId: e.target.value, branchId: '' })}
                >
                  <option value="">Select Business</option>
                  {businesses.map((b) => (
                    <option key={b.id} value={String(b.id)}>{b.businessName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>Branch (Optional for Owner)</label>
                <select
                  style={saInputStyle}
                  value={userForm.branchId}
                  onChange={(e) => setUserForm({ ...userForm, branchId: e.target.value })}
                >
                  <option value="">All Business Branches</option>
                  {filteredFormBranches.map((br) => (
                    <option key={br.id} value={String(br.id)}>{br.branchName}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
            <input
              type="checkbox"
              checked={userForm.active}
              onChange={(e) => setUserForm({ ...userForm, active: e.target.checked })}
              style={{ width: '16px', height: '16px', accentColor: '#4F46E5' }}
            />
            Active Account
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
            <button type="button" style={saSecondaryBtn} onClick={() => setUserModalOpen(false)}>Cancel</button>
            <button type="submit" disabled={savingAction} style={saPrimaryBtn}>
              {savingAction ? 'Saving...' : 'Save User'}
            </button>
          </div>
        </form>
      </SaModal>

      {/* Reset Password Modal */}
      <SaModal
        open={!!pwdModalUser}
        title={`Reset Password: ${pwdModalUser?.username || ''}`}
        onClose={() => setPwdModalUser(null)}
        maxWidth="440px"
      >
        <form onSubmit={handleResetPassword} style={{ display: 'grid', gap: '12px' }}>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '4px' }}>New Password (min 8 chars) *</label>
            <input
              required
              type="password"
              minLength={8}
              style={saInputStyle}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" style={saSecondaryBtn} onClick={() => setPwdModalUser(null)}>Cancel</button>
            <button type="submit" disabled={savingAction} style={saPrimaryBtn}>Reset & Revoke Sessions</button>
          </div>
        </form>
      </SaModal>

      {/* Activity & Sessions Modal */}
      <SaModal
        open={activityModalOpen}
        title={`Activity & Active Sessions${activityData?.user ? ` — ${activityData.user.username}` : ''}`}
        onClose={() => setActivityModalOpen(false)}
        maxWidth="760px"
      >
        {activityLoading ? (
          <p style={{ color: '#475569', fontSize: '14px' }}>Loading sessions and audit trail...</p>
        ) : activityData ? (
          <div style={{ display: 'grid', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <strong style={{ fontSize: '15px', color: '#0F172A' }}>Recent Login Sessions ({activityData.sessions?.length || 0})</strong>
              <button type="button" style={saSecondaryBtn} onClick={() => handleRevokeSessions(activityData.user.id)}>
                Revoke All Active Sessions
              </button>
            </div>
            <div style={{ maxHeight: '200px', overflowY: 'auto', overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', textAlign: 'left', color: '#475569' }}>
                    <th style={{ padding: '9px 10px' }}>IP Address</th>
                    <th style={{ padding: '9px 10px' }}>User Agent</th>
                    <th style={{ padding: '9px 10px' }}>Created</th>
                    <th style={{ padding: '9px 10px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(activityData.sessions || []).map((s: any) => (
                    <tr key={s.id} style={{ borderTop: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '9px 10px' }}>{s.ipAddress || '—'}</td>
                      <td style={{ padding: '9px 10px', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.userAgent || '—'}</td>
                      <td style={{ padding: '9px 10px' }}>{s.createdAt ? new Date(s.createdAt).toLocaleString() : '—'}</td>
                      <td style={{ padding: '9px 10px' }}>
                        <SaStatusBadge status={s.revoked ? 'CANCELLED' : 'ACTIVE'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <strong style={{ fontSize: '15px', color: '#0F172A' }}>Recent Audit Events ({activityData.auditActivities?.length || 0})</strong>
            <div style={{ maxHeight: '220px', overflowY: 'auto', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '10px 12px' }}>
              {(activityData.auditActivities || []).length === 0 ? (
                <p style={{ margin: 0, color: '#475569', fontSize: '14px' }}>No audit entries recorded for this user.</p>
              ) : (
                activityData.auditActivities.map((a: any, idx: number) => (
                  <div key={idx} style={{ padding: '7px 0', borderBottom: '1px solid #F1F5F9', fontSize: '13.5px' }}>
                    <strong>{a.action}</strong> ({a.module}) — {a.description || '—'}{' '}
                    <span style={{ color: '#475569' }}>• {a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </SaModal>

      {/* Per-User Module Permissions Modal */}
      <SaModal
        open={!!permModalUser}
        title={`User Module Permissions — ${permModalUser?.username || ''}`}
        onClose={() => setPermModalUser(null)}
        maxWidth="760px"
      >
        <div style={{ display: 'grid', gap: '10px' }}>
          {modules.map((m) => {
            const cfg = userModuleMap[m.id] || { active: true, perms: ['VIEW'] };
            return (
              <div key={m.id} style={{ padding: '12px 14px', border: '1px solid #E2E8F0', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={cfg.active}
                    onChange={(e) =>
                      setUserModuleMap((prev) => ({
                        ...prev,
                        [m.id]: { ...cfg, active: e.target.checked },
                      }))
                    }
                    style={{ width: '16px', height: '16px', accentColor: '#4F46E5' }}
                  />
                  {m.moduleName} ({m.moduleCode})
                </label>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {ALL_PERM_CODES.map((code) => (
                    <label key={code} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={cfg.perms.includes(code)}
                        onChange={() => {
                          const next = cfg.perms.includes(code)
                            ? cfg.perms.filter((p) => p !== code)
                            : [...cfg.perms, code];
                          setUserModuleMap((prev) => ({
                            ...prev,
                            [m.id]: { ...cfg, perms: next },
                          }));
                        }}
                        style={{ width: '15px', height: '15px', accentColor: '#4F46E5' }}
                      />
                      {code}
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
            <button type="button" style={saSecondaryBtn} onClick={() => setPermModalUser(null)}>Cancel</button>
            <button type="button" disabled={savingAction} style={saPrimaryBtn} onClick={handleSaveUserModulePerms}>
              Save User Permissions
            </button>
          </div>
        </div>
      </SaModal>
    </div>
  );
};
