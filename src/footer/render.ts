import {
  escapeAttribute,
  escapeHtml,
  safeHref,
  type FooterConfig,
  type FooterLink,
} from '../navigation/model.js'

function renderFooterLink(item: FooterLink): string {
  return `<a href="${safeHref(item.href, `footer link "${item.label}"`)}">${escapeHtml(item.label)}</a>`
}

/**
 * Render the approved static-page Footer structure from canonical config.
 * The duplicate hidden .foot-links list is intentionally not carried forward:
 * the Explore/About/Sources columns are the single Footer link presentation.
 */
export function renderFooterFromConfig(config: FooterConfig): string {
  const columns = config.columns
    .map((column) => {
      const body = column.links
        ? column.links.map(renderFooterLink).join('\n            ')
        : `<p>${escapeHtml(column.text ?? '')}</p>`
      return `<div>
            <h3>${escapeHtml(column.title)}</h3>
            ${body}
          </div>`
    })
    .join('\n          ')
  return `<footer class="efr-footer">
      <div class="wrap foot">
        <div class="foot-brand">
          <img
            class="brand-logo"
            src="${escapeAttribute(config.brandLogo.src)}"
            alt="${escapeAttribute(config.brandLogo.alt)}"
            width="${config.brandLogo.width}"
            height="${config.brandLogo.height}"
          />
          <span>${escapeHtml(config.brandName)}</span>
        </div>
        <div class="foot-cols">
          ${columns}
        </div>
        <p class="foot-note">${escapeHtml(config.note)}</p>
      </div>
    </footer>`
}
