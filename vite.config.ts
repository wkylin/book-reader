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

// The library's public navigation works in pairs of original faces. The reader
// also needs individual faces and the library's pagination offsets so a saved
// text position survives reflow, and a PDF can reopen at an exact single page.
export function extendInteractiveBookReadingLocations(): Plugin {
  const adaptations: [string, string][] = [
    [
      'onPageChange:ut,enableKeyboard',
      'onPageChange:ut,qiyuePosition,qiyueOnPositionChange,qiyueReducedMotion,qiyueSourceCount,enableKeyboard',
    ],
    [
      'e}(),nn=Number.isFinite(ge)',
      'e}()||!!qiyueReducedMotion,nn=Number.isFinite(ge)',
    ],
    [
      'background:e.backBackground??e.background}]),[ki,yi,de])',
      'background:e.backBackground??e.background}]).slice(0,qiyueSourceCount??Infinity),[ki,yi,de,qiyueSourceCount])',
    ],
    [
      'Aa=e=>{Cr||Mr||Or.current?.goTo(Xi+2*Math.max(0,Math.floor(e)))};(0,q.useImperativeHandle)(ct,()=>({nextPage:_a,prevPage:Ca,flipTo:Aa}));',
      `Aa=e=>{Cr||Mr||Or.current?.goTo(Xi+2*Math.max(0,Math.floor(e)))};
const qiyueResolveFace=position=>{
  if(!position)return 0;
  let match=0;
  for(let face=0;face<Ri.length;face++){
    const part=Ri[face];
    if(part.sourceIndex>position.index||part.sourceIndex===position.index&&(part.start??0)>position.offset)break;
    match=face;
  }
  return match;
};
const qiyueReportPosition=face=>{
  if(!qiyueOnPositionChange||!Ri[face])return;
  const preferred=qiyuePosition&&qiyueResolveFace(qiyuePosition);
  qiyueOnPositionChange(qiyuePosition&&preferred>=face&&preferred<face+(Xr?1:2)
    ?qiyuePosition:{index:Ri[face].sourceIndex,offset:Ri[face].start??0},face+(Xr?1:2)>=Ri.length);
};
(0,q.useImperativeHandle)(ct,()=>({nextPage:_a,prevPage:Ca,flipTo:Aa,flipToSource:position=>{
  if(Cr||Mr||!Bi||!Or.current)return false;
  const target=Xi+qiyueResolveFace(position),current=Or.current.getPage();
  if(target>=current&&target<current+(Xr?1:2)){qiyueOnPositionChange?.(position,current-Xi+(Xr?1:2)>=Ri.length);return true}
  Or.current.goTo(target,Math.abs(target-current)<=(Xr?1:2));
  return true;
}}));`,
    ],
    [
      'void 0!==lo?Math.min(Xi+2*lo,na):Math.min(so||Ki,na)',
      'qiyuePosition?Math.min(Xi+qiyueResolveFace(qiyuePosition),na):void 0!==lo?Math.min(Xi+2*lo,na):Math.min(so||Ki,na)',
    ],
    [
      'e>=Xi&&e<Qi&&n!==$r.current&&($r.current=n,ut?.(n))',
      'e>=Xi&&e<Qi&&(qiyueReportPosition(t),n!==$r.current&&($r.current=n,ut?.(n)))',
    ],
    [
      `button, a, input, textarea, select, [contenteditable="true"]')||"touch"!==e.pointerType&&this.scrollableTarget(e.target)`,
      `button, a, input, textarea, select, [contenteditable="true"], [data-reader-selectable], [data-reader-pan="true"]')||"touch"!==e.pointerType&&this.scrollableTarget(e.target)`,
    ],
  ]
  return {
    name: 'extend-interactive-book-reading-locations',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/@w\.ui\/wui-react\/dist\/esm\/media\.js(?:\?|$)/.test(id)) return null
      for (const [original, replacement] of adaptations) {
        if (!code.includes(original)) {
          this.error('InteractiveBook reading location handling changed; update the reader adapter.')
        }
        code = code.replace(original, replacement)
      }
      return code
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
  plugins: [extendInteractiveBookInitialAngles(), extendCoverArtworkToBookJoint(), extendInteractiveBookReadingLocations(), react(), tailwindcss()],
  optimizeDeps: { rolldownOptions: { plugins: [extendInteractiveBookInitialAngles(), extendCoverArtworkToBookJoint(), extendInteractiveBookReadingLocations()] } },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
