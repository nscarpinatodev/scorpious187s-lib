/**
 * Token HUD button injection, normalized across the jQuery (v12) and
 * HTMLElement (v13+) shapes of the renderTokenHUD hook.
 *
 * Call once at module scope; the hook stays registered for the session.
 *
 * @param {object} options
 * @param {string}   options.cssClass  Unique class for the button (dedupe key).
 * @param {string}   options.icon      Font Awesome classes (e.g. 'fas fa-store').
 * @param {string}   options.tooltip   Tooltip text (already localized).
 * @param {(actor: Actor, hud: object) => boolean} [options.condition]
 *                                     Show the button only when this returns true.
 * @param {(actor: Actor, hud: object) => void} options.onClick
 */
export function addTokenHudButton({ cssClass, icon, tooltip, condition, onClick }) {
  Hooks.on('renderTokenHUD', (hud, html) => {
    const actor = hud?.object?.actor;
    if (!actor) return;
    if (condition && !condition(actor, hud)) return;

    const root = html instanceof HTMLElement ? html : html?.[0];
    if (!root) return;
    const col = root.querySelector('.col.left') ?? root.querySelector('.left') ?? root;

    // Re-renders re-fire the hook; drop any button a previous render left.
    col.querySelector(`.${cssClass}`)?.remove();

    const btn = document.createElement('div');
    btn.className = `control-icon ${cssClass}`;
    btn.title = tooltip;
    btn.innerHTML = `<i class="${icon}"></i>`;
    btn.addEventListener('click', () => onClick(actor, hud));
    col.appendChild(btn);
  });
}
