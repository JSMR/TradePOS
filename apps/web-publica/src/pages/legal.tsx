import React from "react";
import { CookieConsentBanner } from "../components/CookieConsentBanner";

export default function LegalAndTransparencyPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 text-slate-900">
      <header className="border-b border-slate-300 pb-4">
        <h1 className="text-2xl font-bold">Información Legal, Privacidad y Transparencia — TradePOS</h1>
        <p className="mt-1 text-sm text-slate-700">
          Condiciones claras, sin cobros ocultos ni patrones oscuros.
        </p>
      </header>

      <nav aria-label="Índice legal" className="my-4 rounded border border-slate-300 bg-slate-50 p-3 text-xs">
        <ul className="flex flex-wrap gap-4 font-semibold underline">
          <li><a href="#datos-negocio">Datos del negocio</a></li>
          <li><a href="#privacidad">Política de privacidad y eliminación</a></li>
          <li><a href="#terminos">Términos y condiciones</a></li>
          <li><a href="#reembolsos">Política de reembolso</a></li>
          <li><a href="#cookies">Política de cookies</a></li>
          <li><a href="#menores-baja">Consentimiento parental y baja</a></li>
        </ul>
      </nav>

      <section id="datos-negocio" className="mt-6 space-y-2">
        <h2 className="text-lg font-semibold">1. Datos del negocio</h2>
        <p className="text-sm text-slate-800">
          Responsable de la plataforma: TradePOS (Colombia). Canal oficial de atención y soporte:
          soporte@tradepos.co. Los datos fiscales y de contacto de cada comercio usuario se muestran
          en sus respectivos comprobantes y perfiles.
        </p>
      </section>

      <section id="privacidad" className="mt-6 space-y-2">
        <h2 className="text-lg font-semibold">2. Política de privacidad y eliminación de datos</h2>
        <p className="text-sm text-slate-800">
          Recolectamos únicamente los datos mínimos necesarios para operar el inventario, las remisiones
          y los comprobantes de venta conforme a la Ley 1581 de 2012. No vendemos bases de datos ni
          exigimos información innecesaria al comprador. Todo titular puede solicitar consulta,
          corrección, exportación o eliminación de sus datos personales a través del formulario de
          privacidad o el canal oficial, salvo aquellos registros que deban conservarse por deber legal.
        </p>
      </section>

      <section id="terminos" className="mt-6 space-y-2">
        <h2 className="text-lg font-semibold">3. Términos y condiciones</h2>
        <p className="text-sm text-slate-800">
          TradePOS ofrece herramientas de gestión comercial, inventario y emisión de documentos internos
          y electrónicos. Las remisiones internas son documentos operativos de control y no sustituyen
          facturas electrónicas ni documentos equivalentes ante la DIAN. Cuando el comercio active la
          emisión electrónica, será responsable de contar con su RUT habilitado y resolución de numeración
          vigente. Todos los precios y alcances de cada plan se informan antes de contratar, sin cobros ocultos.
        </p>
      </section>

      <section id="reembolsos" className="mt-6 space-y-2">
        <h2 className="text-lg font-semibold">4. Política de reembolso</h2>
        <p className="text-sm text-slate-800">
          Si adquieres un plan de suscripción y decides cancelar dentro de los primeros 7 días calendario
          sin haber consumido timbres o emisiones electrónicas ante terceros, puedes solicitar el reembolso
          íntegro del valor pagado. Puedes cancelar la renovación en cualquier momento con un clic desde tu
          panel, sin penalidades ocultas.
        </p>
      </section>

      <section id="cookies" className="mt-6 space-y-2">
        <h2 className="text-lg font-semibold">5. Política de cookies</h2>
        <p className="text-sm text-slate-800">
          Utilizamos cookies estrictamente necesarias para mantener la sesión segura y recordar tu
          preferencia de privacidad. Cualquier cookie o métrica opcional permanece desactivada hasta que
          otorgues tu consentimiento explícito en el banner de configuración.
        </p>
      </section>

      <section id="menores-baja" className="mt-6 space-y-2">
        <h2 className="text-lg font-semibold">6. Consentimiento parental y baja de comunicaciones</h2>
        <p className="text-sm text-slate-800">
          Nuestros servicios comerciales están dirigidos a personas mayores de edad o representantes de
          comercios. En caso de tratarse de datos de menores de edad, se requerirá autorización previa
          de sus padres o representantes legales. Todo correo informativo o promocional incluye un enlace
          directo y gratuito para darse de baja de inmediato.
        </p>
      </section>

      <CookieConsentBanner />
    </main>
  );
}