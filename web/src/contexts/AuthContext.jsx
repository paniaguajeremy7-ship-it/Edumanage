import React, { createContext, useContext, useState, useEffect } from 'react';
import PocketBase from 'pocketbase'; // Forzamos la ruta del módulo compilado directo

const pb = new PocketBase('http://127.0.0.1:8090');
pb.autoCancellation(false);

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};


export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    // Check if user is already authenticated
    if (pb.authStore.isValid && pb.authStore.model) {
      setCurrentUser(pb.authStore.model);
      setUserRole(pb.authStore.model.role);
    }
    setInitialLoading(false);

    // Listen for auth changes
    const unsubscribe = pb.authStore.onChange((token, model) => {
      setCurrentUser(model);
      setUserRole(model?.role || null);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    try {
      const authData = await pb.collection('users').authWithPassword(email, password, { $autoCancel: false });
      setCurrentUser(authData.record);
      setUserRole(authData.record.role);
      return { success: true, user: authData.record };
    } catch (error) {
      console.error('Login error:', error);
      throw new Error(error.message || 'Login failed');
    }
  };

  const signup = async (email, password, passwordConfirm, role, additionalData = {}) => {
    try {
      const userData = {
        email,
        password,
        passwordConfirm,
        role,
        ...additionalData
      };
      
      // 1. Crear el registro en PocketBase (¡AQUÍ SE LE QUITARON LOS //!)
      await pb.collection('users').create(userData);
      
      // 2. Autenticar inmediatamente
      const authData = await pb.collection('users').authWithPassword(email, password);
      
      // 3. Sincronizar estados locales de React
      setCurrentUser(authData.record);
      setUserRole(authData.record.role);
      
      return { success: true, user: authData.record };
    } catch (error) {
      console.error('Signup error:', error);
      throw new Error(error.message || 'Signup failed');
    }
  };

  const logout = () => {
    pb.authStore.clear();
    setCurrentUser(null);
    setUserRole(null);
  };

  const value = {
    currentUser,
    userRole,
    login,
    logout,
    signup,
    isAuthenticated: pb.authStore.isValid
  };

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};