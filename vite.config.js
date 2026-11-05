import { defineConfig } from "vite";

// Thumbnails resolved via import.meta.glob("?url") must be emitted as
// files, not inlined as data URIs: 75 option thumbnails would bloat
// the JS bundle (~300KB) and defeat lazy loading.
export default defineConfig({
  build: {
    assetsInlineLimit: 0,
  },
});
