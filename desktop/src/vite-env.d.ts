/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ANIGPU_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
