import React from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Users, CircleDollarSign } from 'lucide-react'
import AppShell from '../../layout/AppShell'
import AdminDashboard from '../../../pages/admin/AdminDashboard'
import UserManagement from '../../../pages/admin/UserManagement'
import GroupManagement from '../../../pages/admin/GroupManagement'
import GroupDetail from '../../../pages/admin/GroupDetail'

const ROLE_LABEL = {
  super_admin: 'Super admin',
  admin: 'Administrator',
  moderator: 'Moderator',
}

const menuItems = [
  { icon: LayoutDashboard,  label: 'Overview', path: '/admin/dashboard', roles: ['super_admin', 'admin', 'moderator'] },
  { icon: Users,            label: 'Users',    path: '/admin/users',     roles: ['super_admin', 'admin', 'moderator'] },
  { icon: CircleDollarSign, label: 'Groups',   path: '/admin/groups',    roles: ['super_admin', 'admin', 'moderator'] },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const adminName = localStorage.getItem('adminName') || 'Admin User'
  const adminRole = localStorage.getItem('adminRole') || 'admin'

  const handleLogout = () => {
    localStorage.removeItem('adminAuthToken')
    localStorage.removeItem('isAdminSession')
    localStorage.removeItem('adminRole')
    localStorage.removeItem('adminName')
    navigate('/admin/login', { replace: true })
  }

  return (
    <AppShell
      navigation={menuItems.filter((item) => item.roles.includes(adminRole))}
      isActive={(item, pathname) => pathname.startsWith(item.path)}
      home="/admin/dashboard"
      brandSuffix="Admin"
      account={{ name: adminName, detail: ROLE_LABEL[adminRole] || adminRole }}
      onLogout={handleLogout}
    >
      <Routes>
        <Route path="/dashboard"        element={<AdminDashboard />} />
        <Route path="/users"            element={<UserManagement />} />
        <Route path="/groups"           element={<GroupManagement />} />
        <Route path="/groups/:id"       element={<GroupDetail />} />
      </Routes>
    </AppShell>
  )
}
