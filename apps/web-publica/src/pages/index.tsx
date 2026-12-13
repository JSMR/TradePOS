import React from "react";
import Link from "next/link";
import { CookieConsentBanner } from "../components/CookieConsentBanner";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="mx-auto max-w-5xl px-6 py-12">
        {/* Encabezado */}
        <header className="border-b border-slate-200 pb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            TradePOS · Operación comercial y digital
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Punto de venta, remisiones e inventario modular para tu comercio
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-700">
            Organiza ventas, remisiones internas, existencias por sede, turnos de caja y pedidos de
            tienda online con aislamiento de datos por comercio y emisión electrónica opcional
            cuando cuentes con tu numeración y conexión configurada.
          </p>

          <nav aria-label="Navegación principal" className="mt-6 flex flex-wrap gap-3">
            <a
              href="#modulos"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Ver módulos
            </a>
            <Link
              href="/legal"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Privacidad y términos
            </Link>
            <Link
              href="/legal#cookies"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              Cookies
            </Link>
          </nav>
        </header>

        {/* Módulos */}
        <section id="modulos" className="py-10">
          <h2 className="text-xl font-bold">Qué resuelve TradePOS</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold">POS y remisiones operativas</h3>
              <p className="mt-2 text-sm text-slate-700">
                Registra ventas y remisiones que reservan inventario y pasan a venta sin confundir
                el control operativo con documentos fiscales electrónicos.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold">Inventario y control de stock</h3>
              <p className="mt-2 text-sm text-slate-700">
                Sigue existencias físicas, cantidades reservadas y disponibilidad real por sede o
                variante, activando solo los módulos que tu operación necesita.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold">Roles, caja y privacidad</h3>
              <p className="mt-2 text-sm text-slate-700">
                Define permisos por rol, controla cierres de turno y gestiona clientes con datos
                mínimos, consentimientos explícitos y solicitudes de baja o eliminación.
              </p>
            </article>
          </div>
        </section>

        {/* Transparencia */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">Transparencia y preparación electrónica</h2>
          <p className="mt-2 text-sm text-slate-700">
            TradePOS está pensado para adaptarse a cada etapa del comercio: puedes operar con
            remisiones y comprobantes internos y activar la emisión electrónica (como Factura
            Electrónica o DEE POS en Colombia) cuando el negocio tenga habilitación, numeración y
            conexión listas. Sin cobros ocultos ni casillas premarcadas.
          </p>
        </section>

        {/* Pie de página */}
        <footer className="mt-12 flex flex-col justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-600 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold text-slate-800">TradePOS</p>
            <p className="mt-1">
              Responsable del proyecto: TradePOS · Contacto y soporte: canal oficial del comercio.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 underline">
            <Link href="/legal#privacidad" className="hover:text-slate-900">
              Política de privacidad y términos
            </Link>
            <Link href="/legal#reembolsos" className="hover:text-slate-900">
              Reembolsos
            </Link>
            <Link href="/legal#eliminacion" className="hover:text-slate-900">
              Baja y eliminación de datos
            </Link>
          </div>
        </footer>
      </main>

      <CookieConsentBanner />
    </div>
  );
}