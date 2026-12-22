/**
 * Token HUD button injection (Foundry v13+, where the HUD is an ApplicationV2
 * and `renderTokenHUD` hands over its HTMLElement).
 *
 * The button is built the way core builds its own HUD controls: a
 * `<button type="button" class="control-icon">` with `data-tooltip` and an
 * `aria-label`, so it picks up core styling, focus and tooltips.
 *
 * `icon`, `tooltip` and `active` may be functions of (actor, hud) for buttons
 * that show state (a toggle). They are evaluated on every HUD render and again
 * after `onClick` settles, so a toggle repaints itself without re-rendering
 * the HUD.
 *
 * Call once at module scope or from a hook; the hook stays registered for the
 * session.
 *
 * @param {object} options
 * @param {string}   options.cssClass  Unique class for the button (dedupe key).
 * @param {string|((actor: Actor, hud: object) => string)} options.icon
 *                                     Font Awesome classes (e.g. 'fas fa-store').
 * @param {string|((actor: Actor, hud: object) => string)} options.tooltip
 *                                     Tooltip text (already localized).
 * @param {(actor: Actor, hud: object) => boolean} [options.active]
 *                                     Adds core's `active` class while true.
 * @param {(actor: Actor, hud: object) => boolean} [options.condition]
 *                                     Show the button only when this returns true.
 * @param {boolean} [options.requireActor=true]
 *                                     Skip tokens that have no actor. Pass false for
 *                                     a button that acts on the token itself; `actor`
 *                                     may then be null in every callback.
 * @param {(actor: Actor, hud: object, event: PointerEvent) => void|Promise<void>} options.onClick
 * @returns {number} The hook id, for `Hooks.off('renderTokenHUD', id)`.
 */
export function addTokenHudButton({ cssClass, icon, tooltip, active, condition, onClick, requireActor = true }) {
  const resolve = (value, actor, hud) => (typeof value === 'function' ? value(actor, hud) : value);

  return Hooks.on('renderTokenHUD', (hud, html) => {
    const actor = hud?.actor ?? hud?.object?.actor ?? null;
    if (requireActor && !actor) return;
    if (condition && !condition(actor, hud)) return;

    const root = html instanceof HTMLElement ? html : html?.[0];
    if (!root) return;
    const col = root.querySelector('.col.left') ?? root;

    // Re-renders re-fire the hook; drop any button a previous render left.
    col.querySelector(`.${cssClass}`)?.remove();

    const btn = document.createElement('button');
    btn.type = 'button';
    const i = document.createElement('i');
    i.inert = true;
    btn.append(i);

    const paint = () => {
      const tip = resolve(tooltip, actor, hud) ?? '';
      btn.className = `control-icon ${cssClass}${active?.(actor, hud) ? ' active' : ''}`;
      btn.dataset.tooltip = tip;
      btn.setAttribute('aria-label', tip);
      i.className = resolve(icon, actor, hud) ?? '';
    };
    paint();

    btn.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      await onClick(actor, hud, event);
      if (btn.isConnected) paint();
    });
    col.append(btn);
  });
}
