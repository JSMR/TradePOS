import React from "react";
import Link from "next/link";
import { CookieConsentBanner } from "../components/CookieConsentBanner";

export default function LegalPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 text-slate-900">
      <header className="border-b border-slate-300 pb-4">
        <div className="mb-3">
          <Link
            href="/"
            className="inline-block rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            ← Volver al inicio
          </Link>
        </div>
        <h1 className="text-2xl font-bold">TradePOS — Privacidad, Términos y Transparencia</h1>
        <p className="mt-1 text-xs text-slate-700">
          Información clara sobre uso de datos, cookies, remisiones vs. emisión electrónica,
          reembolsos, baja y derechos de privacidad.
        </p>
      </header>

      <nav aria-label="Secciones legales" className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
        <a href="#privacidad" className="underline hover:text-slate-700">
          Privacidad y datos
        </a>
        <a href="#cookies" className="underline hover:text-slate-700">
          Cookies
        </a>
        <a href="#terminos" className="underline hover:text-slate-700">
          Términos y emisión
        </a>
        <a href="#reembolsos" className="underline hover:text-slate-700">
          Reembolsos y transparencia
        </a>
        <a href="#baja-eliminacion" className="underline hover:text-slate-700">
          Baja y eliminación de datos
        </a>
      </nav>

      <div className="mt-6 space-y-6 text-sm leading-relaxed">
        <section id="privacidad" className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-base font-bold">1. Privacidad y minimización de datos</h2>
          <p className="mt-2 text-xs text-slate-800">
            Recolectamos únicamente los datos estrictamente necesarios para operar el punto de venta,
            el inventario, las remisiones o las solicitudes que tú decidas enviar. Cada comercio opera
            de forma aislada mediante reglas de seguridad por comercio (RLS). No vendemos
            datos personales ni usamos patrones oscuros para ocultar opciones.
          </p>
        </section>

        <section id="cookies" className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-base font-bold">2. Política de cookies y almacenamiento local</h2>
          <p className="mt-2 text-xs text-slate-800">
            El almacenamiento o las cookies estrictamente necesarias permiten recordar tus
            preferencias básicas del sitio. Las métricas opcionales permanecen desactivadas por
            defecto hasta que otorgues tu consentimiento explícito, y puedes cambiar tu decisión en
            cualquier momento sin perder acceso al contenido.
          </p>
        </section>

        <section id="terminos" className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-base font-bold">
            3. Términos de uso, remisiones y emisión electrónica
          </h2>
          <p className="mt-2 text-xs text-slate-800">
            Las remisiones internas son documentos operativos para control de entregas, apartados o
            pedidos de tienda online y no sustituyen por sí solas los documentos fiscales
            electrónicos cuando el comercio esté obligado o decida emitirlos. La emisión
            electrónica (como Factura Electrónica o DEE POS en Colombia) se habilita únicamente cuando
            el comercio configura su resolución de numeración y conexión correspondiente.
          </p>
        </section>

        <section id="reembolsos" className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-base font-bold">
            4. Reembolsos, sin cobros ocultos y veracidad de información
          </h2>
          <p className="mt-2 text-xs text-slate-800">
            Publicamos condiciones claras antes de cualquier suscripción o contratación: no existen
            cobros ocultos, renovaciones disfrazadas, reseñas simuladas ni afirmaciones sin
            respaldo. Las políticas de devolución o reembolso aplicables a cada comercio o plan se
            informan de manera explícita y visible antes de confirmar cualquier operación.
          </p>
        </section>

        <section id="baja-eliminacion" className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-base font-bold">
            5. Datos del negocio, menores de edad, baja y eliminación de datos
          </h2>
          <p className="mt-2 text-xs text-slate-800">
            Los datos de identificación del comercio responsable y sus canales de atención se
            publican de forma transparente en la plataforma. Nuestros servicios están dirigidos a
            comercios y personas mayores de edad; cuando aplique, no se recaban datos de menores
            sin el consentimiento parental o de quien ejerza la patria potestad conforme a la ley.
            Puedes solicitar la baja de comunicaciones opcionales o la eliminación/exportación de tus
            datos en cualquier momento a través de los canales indicados por el comercio o en la
            sección de privacidad de la aplicación.
          </p>
        </section>
      </div>

      <footer className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-700">
        <p>
          Enlace directo de baja de comunicaciones opcionales: puedes desactivarlas en tu
          preferencia de privacidad o solicitarlo directamente al responsable del tratamiento.
        </p>
      </footer>

      <CookieConsentBanner />
    </main>
  );
}