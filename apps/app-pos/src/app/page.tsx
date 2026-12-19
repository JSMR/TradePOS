"use client";

import React from "react";
import { AuthSessionCard } from "../components/AuthSessionCard";
import { DEFAULT_ROLE_TEMPLATES, hasPermission, PermissionKey } from "../features/auth-rbac/permissions";
import { getSupabaseRuntimeConfig } from "../lib/supabaseClient";

type NavCard = {
  href: string;
  title: string;
  description: string;
  requiredPermission?: PermissionKey;
};

const OPERATIONAL_CARDS: NavCard[] = [
  {
    href: "/pos",
    title: "POS / Caja y Ventas",
    description: "Registra ventas presenciales, emite comprobantes internos o remisiones y consulta totales.",
    requiredPermission: "can_sell",
  },
  {
    href: "/remisiones",
    title: "Remisiones y Pedidos",
    description: "Administra reservas de stock, remisiones internas y pedidos entrantes de tienda online.",
    requiredPermission: "can_issue_remission",
  },
  {
    href: "/inventario",
    title: "Inventario y Kardex",
    description: "Controla existencias por sede, entradas de compra, traslados y mermas/vencimientos.",
    requiredPermission: "can_manage_inventory",
  },
  {
    href: "/caja",
    title: "Control de Caja y Turno",
    description: "Registra base inicial, salidas menores y arqueo al cierre por medio de pago.",
    requiredPermission: "can_manage_branches_and_cash",
  },
  {
    href: "/clientes",
    title: "Clientes y Privacidad",
    description: "Gestiona registros con datos mínimos, consentimientos explícitos y solicitudes de baja o eliminación.",
    requiredPermission: "can_manage_privacy_requests",
  },
  {
    href: "/admin/roles",
    title: "Roles y Permisos",
    description: "Configura matrices de permisos editables para cada rol del comercio.",
    requiredPermission: "can_manage_users_roles",
  },
  {
    href: "/admin/configuracion",
    title: "Configuración del Comercio",
    description: "Activa módulos operativos y prepara la emisión electrónica cuando cuentes con numeración y conexión.",
    requiredPermission: "can_manage_integrations",
  },
  {
    href: "/admin/auditoria",
    title: "Bitácora de Auditoría",
    description: "Revisa el historial de cambios de permisos, conversiones de remisión, cierre de caja y solicitudes de privacidad.",
    requiredPermission: "can_manage_users_roles",
  },
];

export default function AppHomePage() {
  const permissions = DEFAULT_ROLE_TEMPLATES.admin;
  const supabaseStatus = getSupabaseRuntimeConfig();

  const visibleCards = OPERATIONAL_CARDS.filter((card) =>
    card.requiredPermission ? hasPermission(permissions, card.requiredPermission) : true
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 text-slate-900">
      <header className="border-b border-slate-300 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">TradePOS — Panel Operativo</h1>
            <p className="mt-1 text-xs text-slate-700">
              Operación presencial y digital, remisiones internas, inventario y emisión electrónica opcional.
            </p>
          </div>

          <span className="rounded border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800">
            Base de datos:{" "}
            <strong>{supabaseStatus.isConfigured ? "Conectada" : "Modo local / pendiente de conexión"}</strong>
          </span>
        </div>
      </header>

      <div className="mt-6">
        <AuthSessionCard />
      </div>

      <section aria-label="Módulos de TradePOS" className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((card) => (
            <a
              key={card.href}
              href={card.href}
              className="group rounded-lg border border-slate-300 bg-white p-4 transition hover:border-slate-900 focus:outline focus:outline-2 focus:outline-offset-2"
            >
              <h2 className="text-base font-semibold text-slate-900 group-hover:underline">
                {card.title}
              </h2>
              <p className="mt-1.5 text-xs text-slate-700">{card.description}</p>
            </a>
          ))}
        </div>
      </section>

      <footer className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-700">
        <p>
          Transparencia y privacidad: las remisiones internas son control operativo; la emisión
          electrónica solo se activa cuando el comercio configura su habilitación y numeración.
        </p>
      </footer>
    </main>
  );
}