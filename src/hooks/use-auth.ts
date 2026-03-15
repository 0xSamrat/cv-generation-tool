"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase-client";

interface AuthState {
  user: User | null;
  status: "loading" | "authenticated" | "unauthenticated";
}

function setSessionCookie(token: string) {
  document.cookie = `__session=${token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
}

function clearSessionCookie() {
  document.cookie = "__session=; path=/; max-age=0";
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({
    user: null,
    status: "loading",
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Force refresh to get a fresh token
        user.getIdToken(true).then((token) => {
          setSessionCookie(token);
          setState({ user, status: "authenticated" });
        }).catch(() => {
          clearSessionCookie();
          setState({ user: null, status: "unauthenticated" });
        });
      } else {
        clearSessionCookie();
        setState({ user: null, status: "unauthenticated" });
      }
    });

    // Refresh token every 50 minutes (Firebase tokens expire in 60 min)
    const refreshInterval = setInterval(() => {
      const currentUser = auth.currentUser;
      if (currentUser) {
        currentUser.getIdToken(true).then((token) => {
          setSessionCookie(token);
        }).catch(() => {});
      }
    }, 50 * 60 * 1000);

    return () => {
      unsubscribe();
      clearInterval(refreshInterval);
    };
  }, []);

  return state;
}
