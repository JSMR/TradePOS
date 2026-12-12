import React, { useState, useEffect } from "react";

type ConsentState = {
  necessary: true;
  analytics: boolean;
};

const STORAGE_KEY = "tradepos_cookie_consent_v1";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      setVisible(true);
    }
  }, []);

  const saveConsent = (analytics: boolean) => {
    const payload: ConsentState = { necessary: true, analytics };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <section
      aria-label="Aviso de cookies"
      role="region"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-lg border border-slate-300 bg-white p-4 text-slate-900 shadow-lg"
    >
      <p className="text-sm font-medium">
        Usamos cookies técnicas necesarias para el funcionamiento y, solo si lo aceptas, métricas opcionales.
      </p>
      <p className="mt-1 text-xs text-slate-700">
        Sin patrones oscuros ni cobros ocultos. Puedes cambiar tu elección en cualquier momento.
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={analyticsEnabled}
            onChange={(e) => setAnalyticsEnabled(e.target.checked)}
            className="h-4 w-4 accent-slate-900 focus:outline focus:outline-2 focus:outline-offset-2"
          />
          <span>Permitir métricas anónimas opcionales</span>
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => saveConsent(false)}
            className="rounded border border-slate-800 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            Solo necesarias
          </button>
          <button
            type="button"
            onClick={() => saveConsent(analyticsEnabled)}
            className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            Guardar preferencia
          </button>
        </div>
      </div>
    </section>
  );
}