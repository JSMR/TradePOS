import React from "react";

type Props = {
  docNumber: string;
  onPrintThermal: () => void;
  onDownloadPdf: () => void;
};

export function PrintReceiptActions({ docNumber, onPrintThermal, onDownloadPdf }: Props) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={`Acciones para documento ${docNumber}`}>
      <button
        type="button"
        onClick={onPrintThermal}
        className="rounded border border-slate-800 bg-white px-3 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100 focus:outline focus:outline-2 focus:outline-offset-2"
      >
        Imprimir tirilla POS
      </button>
      <button
        type="button"
        onClick={onDownloadPdf}
        className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
      >
        Descargar PDF
      </button>
    </div>
  );
}