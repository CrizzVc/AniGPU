# AniGPU Desktop

Esqueleto de escritorio en React + Tauri. El frontend Flutter y el servidor Rust actuales se mantienen sin cambios; este cliente consulta el API existente en `http://127.0.0.1:3000`.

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
cargo run -p anigpu-server
```

Después, desde `desktop/`:

```powershell
npm run tauri dev
```

La URL del backend se puede cambiar al compilar o desarrollar con `VITE_ANIGPU_API`, por ejemplo:

```powershell
$env:VITE_ANIGPU_API = "http://127.0.0.1:3000"
npm run tauri dev
```

La pantalla principal rota el fondo entre los tres animes más recientes de la fuente seleccionada y muestra el carrusel de episodios. Las imágenes se sirven a través de `/api/image`; la navegación a catálogo y la reproducción se migrarán incrementalmente.
