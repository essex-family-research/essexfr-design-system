import type { ChromeModel } from '../navigation/model.js'

/**
 * Thin Astro adapter contract. The generator binds this factory to the shared
 * Menubar/Footer/behaviour artifacts in dist/adapters/astro.mjs. It never
 * redefines navigation, markup, CSS or behaviour and has no Astro dependency.
 */
export interface ChromeRuntime {
  renderMenubar(model: ChromeModel): string
  menubarCss: string
  menubarScript: string
  renderFooter(model: ChromeModel): string
  footerCss: string
}

export interface ChromeAdapter {
  menubarCss: string
  menubarScript: string
  footerCss: string
  renderMenubar(model: ChromeModel): string
  renderFooter(model: ChromeModel): string
}

export function createAstroAdapter(runtime: ChromeRuntime): ChromeAdapter {
  return {
    menubarCss: runtime.menubarCss,
    menubarScript: runtime.menubarScript,
    footerCss: runtime.footerCss,
    renderMenubar(model: ChromeModel): string {
      return runtime.renderMenubar(model)
    },
    renderFooter(model: ChromeModel): string {
      return runtime.renderFooter(model)
    },
  }
}
