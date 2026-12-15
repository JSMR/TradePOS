"use client";

import React, { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabaseClient";
import {
  getActiveMembership,
  getCurrentSessionAndUser,
  signInWithEmail,
  signOutSession,
  type ActiveMembership,
} from "@/lib/authSession";

export function AuthSessionCard() {
  const [user, setUser] = useState<User | null>(null);
  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function syncSession() {
    setLoading(true);
    const { user: currentUser } = await getCurrentSessionAndUser();
    setUser(currentUser);

    if (currentUser) {
      const { membership: activeMember, error } = await getActiveMembership(
        currentUser.id
      );
      setMembership(activeMember);
      setMessage(error ?? null);
    } else {
      setMembership(null);
    }
    setLoading(false);
  }

  useEffect(() => {
    syncSession();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncSession();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    const { error } = await signInWithEmail(email.trim(), password);
    if (error) {
      setMessage(error.message);
    } else {
      await syncSession();
    }
    setSubmitting(false);
  }

  async function handleLogout() {
    setSubmitting(true);
    setMessage(null);
    await signOutSession();
    setUser(null);
    setMembership(null);
    setSubmitting(false);
  }

  if (loading) {
    return (
      <section className="rounded-lg border p-4 text-sm">
        Verificando sesión de Supabase...
      </section>
    );
  }

  return (
    <section className="rounded-lg border p-4 space-y-3">
      <h2 className="text-base font-semibold">Sesión y Comercio (Supabase Auth)</h2>

      {user ? (
        <div className="space-y-2 text-sm">
          <p>
            <strong>Usuario:</strong> {user.email}
          </p>
          <p>
            <strong>User UID (auth.uid()):</strong> <code>{user.id}</code>
          </p>
          {membership ? (
            <>
              <p>
                <strong>Comercio activo:</strong>{" "}
                {membership.tenant_name ?? membership.tenant_id}
              </p>
              <p>
                <strong>Sede por defecto:</strong>{" "}
                {membership.branch_name ?? membership.default_branch_id ?? "No asignada"}
              </p>
              <p className="text-emerald-700 font-medium">
                Membresía activa verificada (RLS habilitado).
              </p>
            </>
          ) : (
            <p className="text-amber-700">
              {message ?? "Sin membresía activa en tenant_members."}
            </p>
          )}
          <button
            type="button"
            onClick={handleLogout}
            disabled={submitting}
            className="rounded border px-3 py-1.5 text-sm font-medium"
          >
            {submitting ? "Cerrando..." : "Cerrar sesión"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleLogin} className="space-y-3 max-w-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Correo</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@tradepos-demo.local"
              className="w-full rounded border px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded border px-3 py-1.5 text-sm"
            />
          </div>
          {message && <p className="text-xs text-red-600">{message}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="rounded border px-3 py-1.5 text-sm font-medium"
          >
            {submitting ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>
      )}
    </section>
  );
}