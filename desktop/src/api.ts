const apiBaseUrl = (
  import.meta.env.VITE_ANIGPU_API ?? "http://127.0.0.1:3000"
).replace(/\/+$/, "");

export interface Source {
  id: string;
  name: string;
}

export interface LatestItem {
  title: string;
  url: string;
  episode?: string;
  image?: string;
  cover?: string;
  animeUrl?: string;
}

export interface TmdbImages {
  poster?: string;
  backdrop?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOptionalString(value: unknown): boolean {
  return value === undefined || typeof value === "string";
}

function isSource(value: unknown): value is Source {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string"
  );
}

function isLatestItem(value: unknown): value is LatestItem {
  return (
    isRecord(value) &&
    typeof value.title === "string" &&
    typeof value.url === "string" &&
    isOptionalString(value.episode) &&
    isOptionalString(value.image) &&
    isOptionalString(value.cover) &&
    isOptionalString(value.animeUrl)
  );
}

function getDataArray(
  body: Record<string, unknown>,
  errorMessage: string,
): unknown[] {
  const data = body.data;
  const items: unknown[] | null = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.data)
      ? data.data
      : null;

  if (!items) {
    throw new Error(errorMessage);
  }

  return items;
}

async function getJson(path: string): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`);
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

  return body;
}

export async function getSources(): Promise<Source[]> {
  const body = await getJson("/api/sources");
  const sources: Source[] = [];
  for (const source of getDataArray(
    body,
    "Respuesta inválida: el servidor no devolvió fuentes.",
  )) {
    if (!isSource(source)) {
      throw new Error("Respuesta inválida: el servidor devolvió una fuente incorrecta.");
    }
    sources.push(source);
  }

  return sources;
}

export async function getLatest(source: string): Promise<LatestItem[]> {
  const params = new URLSearchParams({ source });
  const body = await getJson(`/api/latest?${params.toString()}`);
  const items: LatestItem[] = [];
  for (const item of getDataArray(
    body,
    "Respuesta inválida: el servidor no devolvió episodios.",
  )) {
    if (!isLatestItem(item)) {
      throw new Error("Respuesta inválida: el servidor devolvió un episodio incorrecto.");
    }
    items.push(item);
  }

  return items;
}

export async function getTmdbImages(title: string): Promise<TmdbImages> {
  const params = new URLSearchParams({ title });
  const body = await getJson(`/api/tmdb-images?${params.toString()}`);
  const isImagePath = (value: unknown) =>
    value === undefined || value === null || typeof value === "string";

  if (!isImagePath(body.poster) || !isImagePath(body.backdrop)) {
    throw new Error("Respuesta inválida: TMDB devolvió rutas de imagen incorrectas.");
  }

  return {
    poster: typeof body.poster === "string" ? body.poster : undefined,
    backdrop: typeof body.backdrop === "string" ? body.backdrop : undefined,
  };
}

export function getImageUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const params = new URLSearchParams({ url });
  return `${apiBaseUrl}/api/image?${params.toString()}`;
}
