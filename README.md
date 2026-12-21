# AniGPU
La evolucion natural de Tsukuyomi. Reproduce anime en una interfaz moderna, intuitiva y fluida.

El cliente Flutter actual está en [`frontend/`](frontend/) y se conecta al API de [`crates/anigpu-server`](crates/anigpu-server). Levantá el servidor (`cargo run -p anigpu-server`) y después `flutter run` dentro de `frontend`. Detalle en [frontend/README.md](frontend/README.md).

La nueva aplicación de escritorio React + Tauri está en [`desktop/`](desktop/). Para ejecutarla, inicia el backend Rust y sigue los pasos en [desktop/README.md](desktop/README.md). La migración de pantallas se hará incrementalmente; Flutter permanece intacto.
