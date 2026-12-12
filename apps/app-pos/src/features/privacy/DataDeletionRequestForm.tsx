import React, { useState } from "react";

type Props = {
  onSubmitRequest: (payload: {
    contactValue: string;
    requestType: "delete" | "export";
    confirmed: boolean;
  }) => Promise<void> | void;
};

export function DataDeletionRequestForm({ onSubmitRequest }: Props) {
  const [contactValue, setContactValue] = useState("");
  const [requestType, setRequestType] = useState<"delete" | "export">("delete");
  const [confirmed, setConfirmed] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmittedMessage(null);

    if (!contactValue.trim()) {
      setErrorMessage("Ingresa el correo o identificador registrado para localizar la solicitud.");
      return;
    }
    if (!confirmed) {
      setErrorMessage("Marca la casilla de confirmación para procesar tu solicitud.");
      return;
    }

    await onSubmitRequest({
      contactValue: contactValue.trim(),
      requestType,
      confirmed,
    });

    setSubmittedMessage(
      requestType === "delete"
        ? "Solicitud de eliminación registrada. Conservaremos únicamente lo que por ley deba mantenerse."
        : "Solicitud de exportación de datos registrada."
    );
    setContactValue("");
    setConfirmed(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-w-xl rounded-lg border border-slate-300 bg-white p-5 text-slate-900"
    >
      <h2 className="text-lg font-semibold">Privacidad y gestión de datos</h2>
      <p className="mt-1 text-xs text-slate-700">
        Solicitamos solo lo mínimo indispensable para atender tu petición.
      </p>

      <div className="mt-4">
        <label htmlFor="privacy-request-type" className="block text-sm font-medium">
          Tipo de solicitud
        </label>
        <select
          id="privacy-request-type"
          value={requestType}
          onChange={(e) => setRequestType(e.target.value as "delete" | "export")}
          className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 focus:outline focus:outline-2 focus:outline-offset-2"
        >
          <option value="delete">Eliminar datos personales</option>
          <option value="export">Exportar copia de mis datos</option>
        </select>
      </div>

      <div className="mt-4">
        <label htmlFor="privacy-contact" className="block text-sm font-medium">
          Correo electrónico o identificador del titular
        </label>
        <input
          id="privacy-contact"
          type="text"
          value={contactValue}
          onChange={(e) => setContactValue(e.target.value)}
          required
          className="mt-1 w-full rounded border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900 focus:outline focus:outline-2 focus:outline-offset-2"
        />
      </div>

      <div className="mt-4 flex items-start gap-2">
        <input
          id="privacy-confirm"
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="mt-1 h-4 w-4 accent-slate-900 focus:outline focus:outline-2 focus:outline-offset-2"
        />
        <label htmlFor="privacy-confirm" className="cursor-pointer text-xs text-slate-800">
          Confirmo que soy el titular o representante autorizado y autorizo el tratamiento de este dato únicamente para atender esta solicitud.
        </label>
      </div>

      {errorMessage && (
        <p role="alert" className="mt-3 text-xs font-semibold text-red-800">
          {errorMessage}
        </p>
      )}

      {submittedMessage && (
        <p role="status" className="mt-3 text-xs font-semibold text-emerald-900">
          {submittedMessage}
        </p>
      )}

      <button
        type="submit"
        className="mt-4 rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 focus:outline focus:outline-2 focus:outline-offset-2"
      >
        Enviar solicitud
      </button>
    </form>
  );
}