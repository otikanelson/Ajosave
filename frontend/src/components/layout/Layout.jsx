// frontend/src/components/layout/Layout.jsx

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, Users, CreditCard, Wallet, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AppShell from './AppShell';

const navigation = [
  { path: '/dashboard', icon: Home, label: 'Home' },
  { path: '/groups', icon: Users, label: 'Groups' },
  { path: '/chats', icon: MessageSquare, label: 'Chats' },
  { path: '/payment', icon: CreditCard, label: 'Pay' },
  { path: '/wallet', icon: Wallet, label: 'Wallet' },
];

const isNavActive = (item, pathname) => {
  if (item.path === '/groups') return pathname.startsWith('/groups') && !pathname.includes('/chat');
  if (item.path === '/chats') return pathname === '/chats' || pathname.includes('/chat');
  return pathname === item.path;
};

const Layout = ({ children }) => {
  const { isAuthenticated, loading, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/auth/signin');
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  return (
    <AppShell
      navigation={navigation}
      isActive={isNavActive}
      home="/dashboard"
      account={user && { name: `${user.firstName} ${user.lastName}`, detail: user.email }}
      onLogout={handleLogout}
      showNav={isAuthenticated && !loading}
    >
      {children}
    </AppShell>
  );
};

export default Layout;
