import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import RoleService from '@/services/security/roleService.js';

const ROLE_GROUPS = {
  director: ['director', 'admin'],
  encargado: ['encargado', 'padres', 'padre', 'staff', 'coordinador', 'contable'],
  profesor: ['profesor'],
  estudiante: ['estudiante'],
};

const expandRoles = (roles) => roles.flatMap((role) => ROLE_GROUPS[role] || [role]);

const ProtectedRoute = ({ children, allowedRoles = [], requiredPermission }) => {
  const { isAuthenticated, userRole, permissions } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const expandedRoles = expandRoles(allowedRoles);
  const roleAllowed = expandedRoles.length === 0 || expandedRoles.includes(userRole);
  const permissionAllowed = !requiredPermission || RoleService.hasPermission(permissions, requiredPermission);

  if (!roleAllowed || !permissionAllowed) {
    return <Navigate to={RoleService.getHomeForRole(userRole)} replace />;
  }

  return children;
};

export default ProtectedRoute;
