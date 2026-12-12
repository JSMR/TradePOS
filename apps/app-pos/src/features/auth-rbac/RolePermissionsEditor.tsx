import React from "react";
import { PermissionKey, RolePermissions } from "./permissions";

const PERMISSION_LABELS: Record<PermissionKey, { title: string; helper: string }> = {
  can_sell: {
    title: "Registrar ventas",
    helper: "Permite cobrar en caja/POS o confirmar pedidos.",
  },
  can_issue_remission: {
    title: "Emitir remisiones",
    helper: "Permite crear órdenes o remisiones internas y reservar stock.",
  },
  can_issue_electronic_doc: {
    title: "Emitir documentos electrónicos",
    helper: "Habilita emisión electrónica cuando el comercio tenga numeración activa.",
  },
  can_void_or_credit_note: {
    title: "Anular o emitir notas crédito",
    helper: "Permite reversar o ajustar documentos según reglas del comercio.",
  },
  can_apply_discount: {
    title: "Aplicar descuentos",
    helper: "Permite rebajar precios en una venta o remisión.",
  },
  can_view_cost: {
    title: "Ver costos y márgenes",
    helper: "Muestra precio de compra y utilidad de los productos.",
  },
  can_manage_inventory: {
    title: "Gestionar inventario y mermas",
    helper: "Permite entradas de compra, traslados, ajustes y bajas por vencimiento/daño.",
  },
  can_manage_branches_and_cash: {
    title: "Administrar sedes y cajas",
    helper: "Permite configurar puntos de venta, cajas y cierres.",
  },
  can_manage_users_roles: {
    title: "Gestionar usuarios y roles",
    helper: "Permite crear usuarios y modificar estos permisos.",
  },
  can_manage_integrations: {
    title: "Gestionar integraciones web/API",
    helper: "Permite administrar claves y webhooks para tiendas en línea.",
  },
  can_manage_privacy_requests: {
    title: "Atender solicitudes de privacidad",
    helper: "Permite gestionar exportación o eliminación de datos personales.",
  },
};

type Props = {
  roleName: string;
  permissions: RolePermissions;
  disabled?: boolean;
  onChange: (next: RolePermissions) => void;
};

export function RolePermissionsEditor({
  roleName,
  permissions,
  disabled = false,
  onChange,
}: Props) {
  const togglePermission = (key: PermissionKey) => {
    if (disabled) return;
    onChange({
      ...permissions,
      [key]: !permissions[key],
    });
  };

  return (
    <fieldset
      disabled={disabled}
      className="rounded-lg border border-slate-300 bg-white p-4 text-slate-900"
    >
      <legend className="px-2 text-base font-semibold text-slate-900">
        Permisos del rol: {roleName}
      </legend>

      <div className="mt-2 divide-y divide-slate-200">
        {(Object.keys(PERMISSION_LABELS) as PermissionKey[]).map((key) => {
          const checked = Boolean(permissions[key]);
          const inputId = `perm-${roleName}-${key}`;
          const { title, helper } = PERMISSION_LABELS[key];

          return (
            <div key={key} className="flex items-start justify-between gap-4 py-3">
              <div>
                <label htmlFor={inputId} className="block cursor-pointer text-sm font-medium text-slate-900">
                  {title}
                </label>
                <p className="text-xs text-slate-700">{helper}</p>
              </div>

              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                onChange={() => togglePermission(key)}
                className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-slate-900 focus:outline focus:outline-2 focus:outline-offset-2"
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}