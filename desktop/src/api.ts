const apiBaseUrl = (
  import.meta.env.VITE_ANIGPU_API ?? "http://127.0.0.1:3000"
).replace(/\/+$/, "");

export interface Source {
  id: string;
  name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSource(value: unknown): value is Source {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string"
  );
}

export async function getSources(): Promise<Source[]> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}/api/sources`);
  } catch {
    throw new Error(
      `No se pudo conectar con ${apiBaseUrl}. Comprueba que anigpu-server esté ejecutándose.`,
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(`Respuesta inválida del servidor (${response.status}).`);
  }

  if (!isRecord(body)) {
    throw new Error(`Respuesta inválida del servidor (${response.status}).`);
  }

  if (!response.ok || body.success !== true) {
    throw new Error(
      typeof body.error === "string"
        ? body.error
        : `Error HTTP ${response.status}.`,
    );
  }

  const data = body.data;
  if (!isRecord(data) || !Array.isArray(data.data)) {
    throw new Error("Respuesta inválida: el servidor no devolvió fuentes.");
  }

  const sources: Source[] = [];
  for (const source of data.data) {
    if (!isSource(source)) {
      throw new Error("Respuesta inválida: el servidor devolvió una fuente incorrecta.");
    }
    sources.push(source);
  }

  return sources;
}
