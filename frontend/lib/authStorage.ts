"use client";

import { useMemo, useSyncExternalStore } from "react";

export interface AuthUser {
  name: string;
  email?: string;
  role: string;
  permissions?: string[];
  teacherId?: string | null;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

function notifyAuthChange() {
  window.dispatchEvent(new Event("auth-change"));
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("auth-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("auth-change", callback);
  };
}

function getRawSnapshot() {
  return `${localStorage.getItem("token") ?? ""}|${localStorage.getItem("user") ?? ""}`;
}

function getServerSnapshot() {
  return "|";
}

export function parseStoredUser(raw: string | null): AuthUser | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  return parseStoredUser(localStorage.getItem("user"));
}

export function setAuthSession(session: AuthSession) {
  localStorage.setItem("token", session.token);
  localStorage.setItem("user", JSON.stringify(session.user));
  const maxAge = 60 * 60 * 24;
  document.cookie = `token=${encodeURIComponent(session.token)}; path=/; max-age=${maxAge}; samesite=lax`;
  document.cookie = `role=${encodeURIComponent(session.user.role)}; path=/; max-age=${maxAge}; samesite=lax`;
  notifyAuthChange();
}

export function clearAuthSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  document.cookie = "token=; path=/; max-age=0; samesite=lax";
  document.cookie = "role=; path=/; max-age=0; samesite=lax";
  notifyAuthChange();
}

export function useAuthUser(): AuthUser | null {
  const raw = useSyncExternalStore(subscribe, getRawSnapshot, getServerSnapshot);
  return useMemo(() => {
    const separator = raw.indexOf("|");
    if (separator < 0) return null;
    const token = raw.slice(0, separator);
    const userJson = raw.slice(separator + 1);
    if (!token) return null;
    return parseStoredUser(userJson);
  }, [raw]);
}
