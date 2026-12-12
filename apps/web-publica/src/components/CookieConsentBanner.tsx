"use client";

import React, { useEffect, useState } from "react";

export type CookieConsentChoice = {
  necessary: true;
  optionalAnalytics: boolean;
  updatedAt: string;
};

const STORAGE_KEY = "tradepos_cookie_consent_v1";

export function readCookieConsent(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CookieConsentChoice;
    if (typeof parsed.optionalAnalytics !== "boolean") return null;
    return {
      necessary: true,
      optionalAnalytics: parsed.optionalAnalytics,
      updatedAt: parsed.updatedAt || "",
    };
  } catch {
    return null;
  }
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [optionalAnalytics, setOptionalAnalytics] = useState(false);

  useEffect(() => {
    const saved = readCookieConsent();
    if (!saved) {
      setVisible(true);
    } else {
      setOptionalAnalytics(saved.optionalAnalytics);
    }
  }, []);

  const saveChoice = (allowOptional: boolean) => {
    const choice: CookieConsentChoice = {
      necessary: true,
      optionalAnalytics: allowOptional,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
    } catch {
      // Ignorar si el almacenamiento del navegador está restringido
    }
    setOptionalAnalytics(allowOptional);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Configuración de cookies y privacidad"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-lg border border-slate-900 bg-white p-4 text-slate-900 shadow-lg"
    >
      <div className="space-y-2">
        <h2 className="text-sm font-bold">Preferencias de cookies</h2>
        <p className="text-xs text-slate-700">
          Usamos almacenamiento/cookies estrictamente necesarias para el funcionamiento básico. Las
          métricas opcionales permanecen apagadas salvo que elijas activarlas. Consulta nuestra{" "}
          <a href="/legal#cookies" className="font-semibold underline">
            Política de cookies
          </a>
          .
        </p>

        <div className="pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={optionalAnalytics}
              onChange={(e) => setOptionalAnalytics(e.target.checked)}
              className="h-4 w-4 accent-slate-900 focus:outline focus:outline-2"
            />
            <span>Permitir métricas opcionales de uso (desactivadas por defecto)</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => saveChoice(false)}
            className="rounded border border-slate-900 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            Solo necesarias
          </button>
          <button
            type="button"
            onClick={() => saveChoice(optionalAnalytics)}
            className="rounded border border-slate-700 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-200 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            Guardar preferencia
          </button>
          <button
            type="button"
            onClick={() => saveChoice(true)}
            className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            Aceptar opcionales
          </button>
        </div>
      </div>
    </aside>
  );
}