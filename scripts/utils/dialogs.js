/**
 * Dialog helpers built on DialogV2 (Foundry v13+).
 */

// Looked up on use, not at import, so this file can be loaded outside Foundry.
const dialogV2 = () => foundry.applications.api.DialogV2;

/**
 * Simple yes/no confirmation.
 * @returns {Promise<boolean>} True only when "Yes" was pressed.
 */
export async function confirm(title, content) {
  const result = await dialogV2().confirm({ window: { title }, content, rejectClose: false });
  return result === true;
}

/**
 * Show a multi-button choice dialog.
 * @param {string} title
 * @param {string} content HTML
 * @param {Array<{action: string, label: string}>} buttons
 * @param {object} [options]
 * @param {*} [options.dismissed='decline'] What to resolve with when the dialog
 *   is closed without a choice. Pass null to tell a dismissal apart from a
 *   "decline" button.
 * @returns {Promise<string>} The chosen action, or `dismissed` when closed.
 */
export async function promptChoice(title, content, buttons, { dismissed = 'decline' } = {}) {
  const result = await dialogV2().wait({
    window: { title },
    content,
    buttons: buttons.map(b => ({ action: b.action, label: b.label, callback: () => b.action })),
    rejectClose: false,
  });
  return result ?? dismissed;
}

/**
 * Show a slider input dialog.
 * @returns {Promise<number|null>} The selected number, or null if cancelled.
 */
export async function promptSlider(title, content, inputId, min, max, defaultVal = min, unitLabel = '') {
  const sliderHtml = `${content}
    <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
      <input id="${inputId}" name="${inputId}" type="range" min="${min}" max="${max}" value="${defaultVal}" style="flex:1">
      <output id="${inputId}_out" style="min-width:2em;text-align:right;font-weight:bold">${defaultVal}</output>
      ${unitLabel ? `<span>${unitLabel}</span>` : ''}
    </div>`;

  const find = (dialog, id) => dialog?.element?.querySelector(`#${CSS.escape(id)}`) ?? null;

  return dialogV2().prompt({
    window: { title },
    content: sliderHtml,
    ok: {
      // DialogV2 button callbacks receive (event, button, dialog).
      callback: (_event, button, dialog) => {
        const el = find(dialog, inputId) ?? button?.form?.elements?.[inputId];
        return Number(el?.value ?? defaultVal);
      },
    },
    // DialogV2.wait invokes this as a plain function: render(event, dialog).
    render: (_event, dialog) => {
      const slider = find(dialog, inputId);
      const output = find(dialog, `${inputId}_out`);
      if (slider && output) {
        slider.addEventListener('input', () => { output.textContent = slider.value; });
      }
    },
    rejectClose: false,
  });
}
