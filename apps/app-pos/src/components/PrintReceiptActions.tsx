"use client";

import React from "react";

type Props = {
  docNumber: string;
  onPrintThermal: () => void;
  onDownloadPdf: () => void;
};

export function PrintReceiptActions({
  docNumber,
  onPrintThermal,
  onDownloadPdf,
}: Props) {
  return (
    <div
      role="group"
      aria-label={`Opciones de comprobante para ${docNumber}`}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="w-full text-xs font-semibold text-slate-800">
        Comprobante generado: {docNumber}
      </span>

      <button
        type="button"
        onClick={onPrintThermal}
        className="rounded border border-slate-900 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus:outline focus:outline-2 focus:outline-offset-2"
      >
        Imprimir tirilla POS
      </button>

      <button
        type="button"
        onClick={onDownloadPdf}
        className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
      >
        Guardar / Imprimir PDF
      </button>
    </div>
  );
}