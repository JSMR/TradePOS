import React, { useState } from "react";
import { CookieConsentBanner } from "../components/CookieConsentBanner";

export default function HomePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [businessType, setBusinessType] = useState("Comercio físico y digital");
  const [consentMarketing, setConsentMarketing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedMsg(null);

    if (!name.trim() || !email.trim()) {
      setErrorMsg("Completa tu nombre y correo electrónico para responderte.");
      return;
    }
    if (!consentMarketing) {
      setErrorMsg("Marca la casilla de consentimiento para poder contactarte sobre TradePOS.");
      return;
    }

    setSubmittedMsg(
      "Solicitud registrada. Solo usaremos tu correo para responder a tu consulta y podrás darte de baja cuando quieras."
    );
    setName("");
    setEmail("");
    setConsentMarketing(false);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Enlace rápido de accesibilidad para saltar directo al contenido principal */}
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-slate-900 focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Ir al contenido principal
      </a>

      <header className="border-b border-slate-300 bg-slate-50">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <img
              src="/tradepos-logo.svg"
              alt="Logotipo de TradePOS"
              width={36}
              height={36}
              className="h-9 w-9 rounded border border-slate-300 bg-white p-1"
            />
            <div>
              <span className="text-lg font-bold">TradePOS</span>
              <p className="text-xs text-slate-700">Operación presencial y digital para comercios</p>
            </div>
          </div>

          <nav aria-label="Navegación principal" className="flex flex-wrap items-center gap-4 text-sm font-medium">
            <a href="#funciones" className="hover:underline focus:outline focus:outline-2 focus:outline-offset-2">
              Funciones
            </a>
            <a href="#planes" className="hover:underline focus:outline focus:outline-2 focus:outline-offset-2">
              Planes
            </a>
            <a href="#contacto" className="hover:underline focus:outline focus:outline-2 focus:outline-offset-2">
              Contacto
            </a>
            <a href="/legal" className="hover:underline focus:outline focus:outline-2 focus:outline-offset-2">
              Legal y privacidad
            </a>
          </nav>
        </div>
      </header>

      <main id="contenido-principal" className="mx-auto max-w-5xl px-4 py-10">
        {/* Hero principal */}
        <section aria-labelledby="hero-title" className="grid gap-8 md:grid-cols-12 md:items-center">
          <div className="space-y-4 md:col-span-7">
            <h1 id="hero-title" className="text-3xl font-bold leading-tight">
              Ventas presenciales y digitales, inventario, remisiones y facturación en un mismo lugar
            </h1>
            <p className="text-base text-slate-800">
              TradePOS está diseñado para adaptarse a distintos tipos de comercio: empieza con
              remisiones internas y control de existencias, y activa la emisión electrónica en
              Colombia (Factura Electrónica / DEE POS) cuando tu negocio cuente con numeración y
              conexión configurada.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="#contacto"
                className="rounded bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
              >
                Solicitar información del piloto
              </a>
              <a
                href="#planes"
                className="rounded border border-slate-900 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus:outline focus:outline-2 focus:outline-offset-2"
              >
                Ver enfoque de planes
              </a>
            </div>
          </div>

          <div className="md:col-span-5">
            <img
              src="/pos-preview.svg"
              alt="Esquema visual de caja POS, control de inventario y remisiones en TradePOS"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-4"
            />
          </div>
        </section>

        {/* Funciones clave */}
        <section id="funciones" aria-labelledby="funciones-title" className="mt-14 border-t border-slate-200 pt-10">
          <h2 id="funciones-title" className="text-2xl font-bold">
            Funciones pensadas para crecer sin complicaciones
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <article className="rounded-lg border border-slate-300 bg-white p-4">
              <h3 className="text-base font-semibold">Mostrador y venta digital</h3>
              <p className="mt-1 text-sm text-slate-700">
                Maneja cajas, sedes, impresión en tirilla POS o PDF y sincronización de stock y
                pedidos con tiendas en línea mediante API y webhooks.
              </p>
            </article>

            <article className="rounded-lg border border-slate-300 bg-white p-4">
              <h3 className="text-base font-semibold">Remisiones y documentos</h3>
              <p className="mt-1 text-sm text-slate-700">
                Separa remisiones operativas internas (con reserva de stock) de comprobantes de venta
                y documentos electrónicos cuando estén habilitados.
              </p>
            </article>

            <article className="rounded-lg border border-slate-300 bg-white p-4">
              <h3 className="text-base font-semibold">Roles y permisos editables</h3>
              <p className="mt-1 text-sm text-slate-700">
                El administrador define qué puede hacer cada usuario (vender, revisar inventario, ver
                costos, anular/emitir notas o administrar accesos).
              </p>
            </article>
          </div>
        </section>

        {/* Planes transparentes sin cobros ocultos */}
        <section id="planes" aria-labelledby="planes-title" className="mt-14 border-t border-slate-200 pt-10">
          <h2 id="planes-title" className="text-2xl font-bold">
            Transparencia desde el inicio (sin cobros ocultos)
          </h2>
          <p className="mt-2 text-sm text-slate-700">
            Cada etapa se comunica con condiciones claras antes de activar cualquier servicio adicional.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <article className="rounded-lg border border-slate-300 bg-white p-5">
              <h3 className="text-lg font-semibold">Fase Piloto / Operación Base</h3>
              <p className="mt-2 text-sm text-slate-800">
                Ideal para validar el flujo de caja, inventario, remisiones internas y permisos en tu
                propio comercio con infraestructura de bajo costo.
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-700">
                <li>Sin cargos sorpresa ni suscripciones automáticas ocultas.</li>
                <li>Datos mínimos y políticas de privacidad visibles.</li>
              </ul>
            </article>

            <article className="rounded-lg border border-slate-300 bg-white p-5">
              <h3 className="text-lg font-semibold">Pymes y Tiendas Online</h3>
              <p className="mt-2 text-sm text-slate-800">
                Pensado para comercios que requieren múltiples sedes/cajas, integración con tiendas
                web y conexión a emisión electrónica en Colombia cuando cuenten con su habilitación y numeración.
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-700">
                <li>Costos adicionales de terceros (si aplican, como proveedor tecnológico) informados por separado.</li>
                <li>Cancelación y exportación/eliminación de datos bajo reglas claras.</li>
              </ul>
            </article>
          </div>
        </section>

        {/* Formulario con consentimiento explícito y baja */}
        <section id="contacto" aria-labelledby="contacto-title" className="mt-14 border-t border-slate-200 pt-10">
          <h2 id="contacto-title" className="text-2xl font-bold">
            Contacto y seguimiento
          </h2>
          <p className="mt-1 text-sm text-slate-700">
            Pedimos solo lo básico para responderte. No usamos casillas marcadas por defecto.
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-5 max-w-xl space-y-4 rounded-lg border border-slate-300 bg-white p-5"
          >
            <div>
              <label htmlFor="lead-name" className="block text-sm font-medium">
                Nombre o nombre del comercio
              </label>
              <input
                id="lead-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-offset-2"
              />
            </div>

            <div>
              <label htmlFor="lead-email" className="block text-sm font-medium">
                Correo electrónico
              </label>
              <input
                id="lead-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-offset-2"
              />
            </div>

            <div>
              <label htmlFor="lead-business-type" className="block text-sm font-medium">
                Tipo de operación
              </label>
              <select
                id="lead-business-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm focus:outline focus:outline-2 focus:outline-offset-2"
              >
                <option value="Comercio físico y digital">Comercio físico y digital</option>
                <option value="Puesto físico / minimercado / tienda">Puesto físico / minimercado / tienda</option>
                <option value="Tienda online / e-commerce">Tienda online / e-commerce</option>
                <option value="Servicios o modelo mixto">Servicios o modelo mixto</option>
              </select>
            </div>

            <div className="flex items-start gap-2">
              <input
                id="lead-consent"
                type="checkbox"
                checked={consentMarketing}
                onChange={(e) => setConsentMarketing(e.target.checked)}
                className="mt-1 h-4 w-4 accent-slate-900 focus:outline focus:outline-2 focus:outline-offset-2"
              />
              <label htmlFor="lead-consent" className="cursor-pointer text-xs text-slate-800">
                Autorizo que TradePOS use mi correo únicamente para responder esta consulta y enviarme
                novedades relacionadas con mi solicitud. Revisa la{" "}
                <a href="/legal#privacidad" className="underline font-semibold">
                  Política de privacidad
                </a>
                .
              </label>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-semibold text-red-800">
                {errorMsg}
              </p>
            )}
            {submittedMsg && (
              <p role="status" className="text-xs font-semibold text-emerald-900">
                {submittedMsg}
              </p>
            )}

            <button
              type="submit"
              className="rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              Enviar consulta
            </button>
          </form>
        </section>
      </main>

      <footer className="mt-16 border-t border-slate-300 bg-slate-50 py-6 text-xs text-slate-700">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4">
          <div>
            <p className="font-semibold text-slate-900">TradePOS</p>
            <p>
              Contacto: soporte@tradepos.co ·{" "}
              <a href="/legal#datos-negocio" className="underline">
                Datos del negocio
              </a>{" "}
              ·{" "}
              <a href="/legal#menores-baja" className="underline">
                Darse de baja de correos
              </a>
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <a href="/legal#privacidad" className="underline">Privacidad</a>
            <a href="/legal#terminos" className="underline">Términos</a>
            <a href="/legal#reembolsos" className="underline">Reembolsos</a>
            <a href="/legal#cookies" className="underline">Cookies</a>
          </div>
        </div>
      </footer>

      <CookieConsentBanner />
    </div>
  );
}