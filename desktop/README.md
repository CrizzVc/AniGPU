# AniGPU Desktop

Cliente de escritorio React + Tauri. El frontend Flutter se mantiene sin cambios; este cliente consulta el servidor Rust en `http://127.0.0.1:3000`.

## Requisitos

- Node.js y npm
- Rust y Cargo
- En Windows: Microsoft C++ Build Tools y WebView2 Runtime, según los requisitos de Tauri

## Desarrollo

Desde esta carpeta, instala las dependencias una vez:

```powershell
npm install
```

Inicia el servidor Rust en otra terminal desde la raíz del repositorio:

```powershell
$env:TMDB_API_KEY = "tu_clave_de_TMDB"
cargo run -p anigpu-server
```

La clave se lee solo desde el entorno del servidor; no la pongas en el código ni en el frontend.

Después, desde `desktop/`:

```powershell
npm run tauri dev
```

La URL del backend se puede cambiar al compilar o desarrollar con `VITE_ANIGPU_API`, por ejemplo:

```powershell
$env:VITE_ANIGPU_API = "http://127.0.0.1:3000"
npm run tauri dev
```

La pantalla principal rota el fondo entre los tres animes más recientes de la fuente seleccionada y muestra el carrusel de episodios. TMDB solo se usa para series cuyo género incluya animación; si no encuentra una imagen, se conserva la imagen de la fuente. Para títulos en japonés, el servidor intenta también buscar el título en inglés. Las imágenes de la fuente se sirven a través de `/api/image`; la navegación a catálogo y la reproducción se migrarán incrementalmente.
