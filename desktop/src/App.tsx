import { useEffect, useRef, useState } from "react";
import {
  getImageUrl,
  getLatest,
  getSources,
  getTmdbImages,
  type LatestItem,
  type Source,
  type TmdbImages,
} from "./api";

type ConnectionState = "loading" | "connected" | "error";

export default function App() {
  const [sources, setSources] = useState<Source[]>([]);
  const [selectedSource, setSelectedSource] = useState("");
  const [items, setItems] = useState<LatestItem[]>([]);
  const [tmdbImages, setTmdbImages] = useState<Record<string, TmdbImages>>({});
  const [tmdbError, setTmdbError] = useState("");
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [state, setState] = useState<ConnectionState>("loading");
  const [error, setError] = useState("");
  const latestTrack = useRef<HTMLDivElement>(null);
  const featuredItems = getRecentAnimes(items);
  const featured = featuredItems[featuredIndex];
  const featuredRequestKey = featuredItems.map(animeKey).join("|");
  const featuredImage = featured ? tmdbImages[animeKey(featured)] : undefined;
  const heroImage =
    featuredImage?.backdrop ||
    featuredImage?.poster ||
    getImageUrl(featured?.cover || featured?.image);

  async function loadHome(sourceId?: string) {
    setState("loading");
    setError("");

    try {
      const availableSources =
        sources.length > 0 ? sources : await getSources();
      setSources(availableSources);

      const activeSource =
        sourceId || selectedSource || availableSources[0]?.id;
      if (!activeSource) {
        throw new Error("No hay fuentes de anime disponibles.");
      }

      setSelectedSource(activeSource);
      setItems(await getLatest(activeSource));
      setFeaturedIndex(0);
      setState("connected");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Error desconocido al cargar el inicio.",
      );
      setState("error");
    }
  }

  useEffect(() => {
    void loadHome();
  }, []);

  useEffect(() => {
    if (state !== "connected" || featuredItems.length < 2) return;

    const timer = window.setInterval(() => {
      setFeaturedIndex((index) => (index + 1) % featuredItems.length);
    }, 7000);

    return () => window.clearInterval(timer);
  }, [featuredItems.length, state]);

  useEffect(() => {
    if (state !== "connected" || featuredItems.length === 0) return;

    let active = true;
    setTmdbImages({});
    setTmdbError("");

    async function loadTmdbImages() {
      const results = await Promise.all(
        featuredItems.map(async (item) => {
          try {
            return {
              ok: true as const,
              key: animeKey(item),
              images: await getTmdbImages(item.title),
            };
          } catch (reason) {
            return {
              ok: false as const,
              key: animeKey(item),
              error:
                reason instanceof Error
                  ? reason.message
                  : "Error desconocido al buscar imágenes en TMDB.",
            };
          }
        }),
      );

      if (!active) return;

      const nextImages: Record<string, TmdbImages> = {};
      let firstError: string | undefined;
      for (const result of results) {
        if (result.ok) {
          nextImages[result.key] = result.images;
        } else {
          if (firstError === undefined) firstError = result.error;
        }
      }

      setTmdbImages(nextImages);
      setTmdbError(firstError ?? "");
    }

    void loadTmdbImages();
    return () => {
      active = false;
    };
  }, [featuredRequestKey, selectedSource, state]);

  function scrollLatest(direction: number) {
    const track = latestTrack.current;
    if (!track) return;
    track.scrollBy({
      left: direction * track.clientWidth * 0.8,
      behavior: "smooth",
    });
  }

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Navegación principal">
        <div className="sidebar-avatar" aria-label="AniGPU">
          A
        </div>
        <nav className="sidebar-nav" aria-label="Secciones">
          <span className="sidebar-icon active" aria-label="Inicio" title="Inicio">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m3.5 10 8.5-7 8.5 7v10a1 1 0 0 1-1 1h-5.3v-6.2H9.3V21H4.5a1 1 0 0 1-1-1z" />
            </svg>
          </span>
          <span className="sidebar-icon" aria-hidden="true" title="Buscar">
            <svg viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.3 4.3" />
            </svg>
          </span>
          <span className="sidebar-icon" aria-hidden="true" title="Catálogo">
            <svg viewBox="0 0 24 24">
              <path d="M5 4.5h14v15H5zM8 8h8M8 12h8M8 16h5" />
            </svg>
          </span>
          <span className="sidebar-icon" aria-hidden="true" title="Ajustes">
            <svg viewBox="0 0 24 24">
              <path d="M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z" />
              <path d="m19.4 13.5 1.1.8-1.6 2.8-1.3-.5a7.8 7.8 0 0 1-1.4.8l-.2 1.4h-3.2l-.2-1.4a7.8 7.8 0 0 1-1.4-.8l-1.3.5-1.6-2.8 1.1-.8a7.4 7.4 0 0 1 0-1.6l-1.1-.8 1.6-2.8 1.3.5a7.8 7.8 0 0 1 1.4-.8l.2-1.4h3.2l.2 1.4a7.8 7.8 0 0 1 1.4.8l1.3-.5 1.6 2.8-1.1.8a7.4 7.4 0 0 1 0 1.6Z" />
            </svg>
          </span>
        </nav>
      </aside>

      <div className="main-content">
        <section className="hero" aria-label="Anime destacado">
          {heroImage && (
            <img
              key={heroImage}
              className="hero-background"
              src={heroImage}
              alt=""
            />
          )}
          {!heroImage && <div className="hero-placeholder">TMDB</div>}
          <div className="hero-scrim" />

          <div className="hero-toolbar">
            <label className="source-picker">
              <span className="visually-hidden">Fuente de anime</span>
              <select
                aria-label="Fuente de anime"
                disabled={state === "loading" || sources.length === 0}
                onChange={(event) => void loadHome(event.target.value)}
                value={selectedSource}
              >
                {sources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </select>
            </label>
            {tmdbError && (
              <p className="tmdb-error" role="status">
                {tmdbError}
              </p>
            )}
          </div>

          <div className="hero-copy">
            {state === "loading" && (
              <p className="hero-status">Cargando episodios…</p>
            )}

            {state === "error" && (
              <div className="hero-error">
                <h1>No se pudo cargar el inicio</h1>
                <p>{error}</p>
                <button
                  className="retry-button"
                  onClick={() => void loadHome()}
                  type="button"
                >
                  Reintentar
                </button>
              </div>
            )}

            {state === "connected" && featured && (
              <div className="featured-info">
                <h1>{featured.title}</h1>
                <p>{episodeLabel(featured.episode)}</p>
                <a
                  className="details-button"
                  href={featured.animeUrl || featured.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  Ver detalles
                </a>
              </div>
            )}

            {state === "connected" && !featured && (
              <div className="featured-info">
                <h1>Sin episodios recientes</h1>
              </div>
            )}
          </div>

          {featuredItems.length > 1 && (
            <div className="hero-pagination" aria-label="Animes destacados">
              {featuredItems.map((item, index) => (
                <button
                  key={`${item.url}-${index}`}
                  aria-label={`Mostrar ${item.title}`}
                  aria-pressed={index === featuredIndex}
                  className={index === featuredIndex ? "active" : ""}
                  onClick={() => setFeaturedIndex(index)}
                  type="button"
                />
              ))}
            </div>
          )}
        </section>

        <section className="latest-section" aria-label="Últimos episodios">
          <div className="section-heading">
            <h2>Últimos episodios</h2>
            <div className="carousel-controls">
              <button
                aria-label="Episodios anteriores"
                disabled={items.length === 0}
                onClick={() => scrollLatest(-1)}
                type="button"
              >
                ‹
              </button>
              <button
                aria-label="Más episodios"
                disabled={items.length === 0}
                onClick={() => scrollLatest(1)}
                type="button"
              >
                ›
              </button>
            </div>
          </div>

          <div className="latest-track" ref={latestTrack}>
            {items.map((item, index) => {
              const image = getImageUrl(item.cover || item.image);
              return (
                <article className="episode-card" key={`${item.url}-${index}`}>
                  <span className="episode-image">
                    {image ? (
                      <img alt="" loading="lazy" src={image} />
                    ) : (
                      <span className="image-placeholder">FOTO</span>
                    )}
                  </span>
                  <span className="episode-caption">
                    <strong>{item.title}</strong>
                    <span>{episodeLabel(item.episode)}</span>
                  </span>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

function getRecentAnimes(items: LatestItem[]): LatestItem[] {
  const seen = new Set<string>();
  const recent: LatestItem[] = [];

  for (const item of items) {
    const key = (item.animeUrl || item.title).trim().toLocaleLowerCase();
    if (!key || seen.has(key)) continue;

    seen.add(key);
    recent.push(item);
    if (recent.length === 3) break;
  }

  return recent;
}

function animeKey(item: LatestItem) {
  return (item.animeUrl || item.title).trim().toLocaleLowerCase();
}

function episodeLabel(value?: string) {
  if (!value?.trim()) return "Capítulo";
  if (/^(cap[ií]tulo|episodio)\b/i.test(value.trim())) return value.trim();
  return `Capítulo ${value.trim()}`;
}
