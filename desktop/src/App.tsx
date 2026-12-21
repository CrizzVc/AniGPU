import { useEffect, useState } from "react";
import { getSources, type Source } from "./api";

type ConnectionState = "loading" | "connected" | "error";

export default function App() {
  const [sources, setSources] = useState<Source[]>([]);
  const [state, setState] = useState<ConnectionState>("loading");
  const [error, setError] = useState("");

  async function checkBackend() {
    setState("loading");
    setError("");

    try {
      setSources(await getSources());
      setState("connected");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Error desconocido al conectar.",
      );
      setState("error");
    }
  }

  useEffect(() => {
    void checkBackend();
  }, []);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand" aria-label="AniGPU">
          <span className="brand-mark">A</span>
          <span>AniGPU</span>
        </div>
        <span className="platform-label">DESKTOP · PREVIEW</span>
      </header>

      <section className="welcome">
        <p className="eyebrow">TU ANIME, EN UN SOLO LUGAR</p>
        <h1>Hola, AniGPU.</h1>
        <p className="intro">
          Esta es la nueva base de escritorio. La interfaz se irá migrando aquí
          por etapas; tu backend Rust sigue siendo el mismo.
        </p>

        <div className={`connection-card ${state}`}>
          <div className="connection-heading">
            <div>
              <p className="card-label">ESTADO DEL BACKEND</p>
              <h2>
                {state === "loading" && "Conectando…"}
                {state === "connected" && "Backend conectado"}
                {state === "error" && "Sin conexión"}
              </h2>
            </div>
            <span className="status-dot" aria-hidden="true" />
          </div>

          {state === "connected" && (
            <div className="source-list">
              <p>
                {sources.length === 1
                  ? "Fuente disponible"
                  : `${sources.length} fuentes disponibles`}
              </p>
              {sources.length > 0 && (
                <ul>
                  {sources.map((source) => (
                    <li key={source.id}>{source.name}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {state === "error" && <p className="error-message">{error}</p>}

          <button
            className="retry-button"
            disabled={state === "loading"}
            onClick={() => void checkBackend()}
            type="button"
          >
            {state === "loading" ? "Conectando…" : "Comprobar conexión"}
          </button>
        </div>
      </section>

      <footer>
        <span>React + Tauri</span>
        <span>El reproductor y las pantallas se migrarán después.</span>
      </footer>
    </main>
  );
}
