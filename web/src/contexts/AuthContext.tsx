import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import { firebaseAuth } from '../services/firebase';
import { verifyIsAuthorizedAdmin } from '../services/crsService';

interface AuthContextValue {
  user: User | null;
  isCheckingAuth: boolean;
  isAuthorizedAdmin: boolean;
  unauthorizedEmail: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState<boolean>(false);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseAuth) {
      setIsCheckingAuth(false);
      return;
    }
    return onAuthStateChanged(firebaseAuth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAuthorizedAdmin(false);
        setUnauthorizedEmail(null);
        setIsCheckingAuth(false);
        return;
      }
      setIsCheckingAuth(true);
      const ok = await verifyIsAuthorizedAdmin(nextUser);
      setIsAuthorizedAdmin(ok);
      setUnauthorizedEmail(ok ? null : nextUser.email || 'Current account');
      setIsCheckingAuth(false);
    });
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    if (!firebaseAuth) throw new Error('Firebase Authentication is not configured.');
    await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  };

  const sendResetEmail = async (email: string) => {
    if (!firebaseAuth) throw new Error('Firebase Authentication is not configured.');
    await sendPasswordResetEmail(firebaseAuth, email.trim());
  };

  const signInWithGoogle = async () => {
    if (!firebaseAuth) throw new Error('Firebase Authentication is not configured.');
    await signInWithPopup(firebaseAuth, new GoogleAuthProvider());
  };

  const logout = async () => {
    if (!firebaseAuth) return;
    await signOut(firebaseAuth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isCheckingAuth,
        isAuthorizedAdmin,
        unauthorizedEmail,
        signInWithEmail,
        sendResetEmail,
        signInWithGoogle,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
