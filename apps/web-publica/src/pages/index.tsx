import React from "react";
import { CookieConsentBanner } from "../components/CookieConsentBanner";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 text-slate-900">
      <header className="border-b border-slate-300 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
          TradePOS · Operación comercial y digital
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          Punto de venta, remisiones e inventario modular para tu comercio
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-slate-800">
          Organiza ventas, remisiones internas, existencias por sede, turnos de caja y pedidos
          de tienda online con aislamiento de datos por comercio y emisión electrónica opcional
          cuando cuentes con tu numeración y conexión configurada.
        </p>

        <nav aria-label="Enlaces principales" className="mt-5 flex flex-wrap gap-3 text-sm">
          <a
            href="#modulos"
            className="rounded bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            Ver módulos
          </a>
          <a
            href="/legal"
            className="rounded border border-slate-900 bg-white px-4 py-2 font-semibold text-slate-900 hover:bg-slate-100 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            Privacidad y términos
          </a>
          <a
            href="/legal#cookies"
            className="rounded border border-slate-400 bg-white px-4 py-2 font-semibold text-slate-800 hover:bg-slate-100 focus:outline focus:outline-2 focus:outline-offset-2"
          >
            Cookies
          </a>
        </nav>
      </header>

      <section id="modulos" aria-label="Módulos de la plataforma" className="mt-8">
        <h2 className="text-xl font-bold">Qué resuelve TradePOS</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <article className="rounded-lg border border-slate-300 bg-white p-4">
            <h3 className="text-base font-semibold">POS y remisiones operativas</h3>
            <p className="mt-1.5 text-xs text-slate-700">
              Registra ventas y remisiones que reservan inventario y pasan a venta sin confundir
              el control operativo con documentos fiscales electrónicos.
            </p>
          </article>

          <article className="rounded-lg border border-slate-300 bg-white p-4">
            <h3 className="text-base font-semibold">Inventario y control de stock</h3>
            <p className="mt-1.5 text-xs text-slate-700">
              Sigue existencias físicas, cantidades reservadas y disponibilidad real por sede o
              variante, activando solo los módulos que tu operación necesita.
            </p>
          </article>

          <article className="rounded-lg border border-slate-300 bg-white p-4">
            <h3 className="text-base font-semibold">Roles, caja y privacidad</h3>
            <p className="mt-1.5 text-xs text-slate-700">
              Define permisos por rol, controla cierres de turno y gestiona clientes con datos
              mínimos, consentimientos explícitos y solicitudes de baja o eliminación.
            </p>
          </article>
        </div>
      </section>

      <section
        aria-label="Transparencia y emisión electrónica"
        className="mt-8 rounded-lg border border-slate-300 bg-slate-50 p-5"
      >
        <h2 className="text-lg font-bold">Transparencia y preparación electrónica</h2>
        <p className="mt-2 text-xs text-slate-800">
          TradePOS está pensado para adaptarse a cada etapa del comercio: puedes operar con
          remisiones y comprobantes internos y activar la emisión electrónica (como Factura
          Electrónica o DEE POS en Colombia) cuando el negocio tenga habilitación, numeración y
          conexión listas. Sin cobros ocultos ni casillas premarcadas.
        </p>
      </section>

      <footer className="mt-10 border-t border-slate-300 pt-5 text-xs text-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-slate-900">TradePOS</p>
            <p>
              Responsable del proyecto: TradePOS · Contacto y soporte: canal oficial del comercio.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 font-semibold">
            <a href="/legal" className="underline hover:text-slate-900">
              Política de privacidad y términos
            </a>
            <a href="/legal#reembolsos" className="underline hover:text-slate-900">
              Reembolsos
            </a>
            <a href="/legal#baja-eliminacion" className="underline hover:text-slate-900">
              Baja y eliminación de datos
            </a>
          </div>
        </div>
      </footer>

      <CookieConsentBanner />
    </main>
  );
}