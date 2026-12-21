import { useEffect, useRef, useState } from "react";
import {
  getImageUrl,
  getLatest,
  getSources,
  type LatestItem,
  type Source,
} from "./api";

type ConnectionState = "loading" | "connected" | "error";

export default function App() {
  const [sources, setSources] = useState<Source[]>([]);
  const [selectedSource, setSelectedSource] = useState("");
  const [items, setItems] = useState<LatestItem[]>([]);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [state, setState] = useState<ConnectionState>("loading");
  const [error, setError] = useState("");
  const latestTrack = useRef<HTMLDivElement>(null);
  const featured = items[featuredIndex];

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
        <div className="sidebar-logo" aria-label="AniGPU">
          A
        </div>
        <div
          className="sidebar-current"
          aria-label="Inicio"
          aria-current="page"
          title="Inicio"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m3.5 10 8.5-7 8.5 7v10a1 1 0 0 1-1 1h-5.3v-6.2H9.3V21H4.5a1 1 0 0 1-1-1z" />
          </svg>
        </div>
      </aside>

      <div className="main-content">
        <section className="hero" aria-label="Anime destacado">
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
              </div>
            )}

            {state === "connected" && !featured && (
              <div className="featured-info">
                <h1>Sin episodios recientes</h1>
              </div>
            )}
          </div>

          <div
            className="hero-art"
            role={featured ? "img" : undefined}
            aria-label={featured ? `Imagen de ${featured.title}` : undefined}
          >
            <span className="image-placeholder" aria-hidden="true">
              FOTO
            </span>
            {featured && (featured.cover || featured.image) && (
              <img
                src={getImageUrl(featured.cover ?? featured.image)}
                alt=""
              />
            )}
          </div>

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
          </div>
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
            {items.map((item, index) => (
              <button
                aria-pressed={index === featuredIndex}
                className={`episode-card${index === featuredIndex ? " selected" : ""}`}
                key={`${item.url}-${index}`}
                onClick={() => setFeaturedIndex(index)}
                type="button"
              >
                <span className="episode-image">
                  <span className="image-placeholder" aria-hidden="true">
                    FOTO
                  </span>
                  {(item.cover || item.image) && (
                    <img
                      alt=""
                      loading="lazy"
                      src={getImageUrl(item.cover ?? item.image)}
                    />
                  )}
                </span>
                <span className="episode-caption">
                  <strong>{item.title}</strong>
                  <span>{episodeLabel(item.episode)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function episodeLabel(value?: string) {
  if (!value?.trim()) return "Capítulo";
  if (/^(cap[ií]tulo|episodio)\b/i.test(value.trim())) return value.trim();
  return `Capítulo ${value.trim()}`;
}
