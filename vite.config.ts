import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

// InteractiveBook 7.1.0 clamps its initial angles even though its 3D view accepts
// the wider range during dragging. Permit that same range on the first frame.
export function extendInteractiveBookInitialAngles(): Plugin {
  return {
    name: 'extend-interactive-book-initial-angles',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/@w\.ui\/wui-react\/dist\/esm\/media\.js(?:\?|$)/.test(id)) return null
      const tiltClamp = 'Math.min(30,Math.max(0,ke))'
      const rotationClamp = 'Math.min(60,Math.max(0,we))'
      if (!code.includes(tiltClamp) || !code.includes(rotationClamp)) {
        this.error('InteractiveBook initial angle handling changed; update the angle adapter.')
      }
      return code
        .replace(tiltClamp, 'Math.min(65,Math.max(-65,ke))')
        .replace(rotationClamp, 'Math.min(180,Math.max(-180,we))')
    },
  }
}

// The component's joint-artwork option normally repeats the spine texture. Map
// the front cover's edge instead, using the same coordinates as the cover face.
export function extendCoverArtworkToBookJoint(): Plugin {
  return {
    name: 'extend-cover-artwork-to-book-joint',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/@w\.ui\/wui-react\/dist\/esm\/chunks\/597\.922393c6\.js(?:\?|$)/.test(id)) return null
      const jointMaterial = 'new h({map:Q,color:Q?"#fff":I,roughness:.92,side:c})'
      const jointCoordinates = '4===i?Math.max(0,Math.min(1,(n-y)/(v+1)))'
      if (!code.includes(jointMaterial) || !code.includes(jointCoordinates)) {
        this.error('InteractiveBook joint artwork handling changed; update the cover adapter.')
      }
      return code
        .replace(jointMaterial, 'new h({map:$,color:$?"#fff":I,roughness:.92,side:c})')
        .replace(jointCoordinates, '4===i?Math.max(0,Math.min(1,(n-M)/(T-M)))')
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs keep the build working on GitHub Pages project sites
  // (https://<user>.github.io/book-reader/) as well as local preview servers.
  base: './',
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [extendInteractiveBookInitialAngles(), extendCoverArtworkToBookJoint(), react(), tailwindcss()],
  optimizeDeps: { rolldownOptions: { plugins: [extendInteractiveBookInitialAngles(), extendCoverArtworkToBookJoint()] } },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
