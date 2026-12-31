import type { ChromeModel } from '../navigation/model.js'

/**
 * Thin Worker SSR adapter contract. The generator binds this factory to the
 * shared Menubar/Footer/behaviour artifacts in dist/adapters/worker.mjs.
 * It returns HTML/CSS/script strings for Worker SSR and introduces no runtime
 * dependency between Workers and no Cloudflare Worker for the design system.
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

export function createWorkerAdapter(runtime: ChromeRuntime): ChromeAdapter {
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
