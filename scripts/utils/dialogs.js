/**
 * Dialog helpers: DialogV2 first, legacy Dialog fallback (v12 clients).
 */

/**
 * Simple yes/no confirmation.
 * @returns {Promise<boolean>}
 */
export async function confirm(title, content) {
  if (foundry?.applications?.api?.DialogV2) {
    const result = await foundry.applications.api.DialogV2.confirm({
      window: { title }, content, rejectClose: false,
    });
    return result === true;
  }
  return (await Dialog.confirm({ title, content, defaultYes: false })) === true;
}

/**
 * Show a multi-button choice dialog.
 * @param {string} title
 * @param {string} content HTML
 * @param {Array<{action: string, label: string}>} buttons
 * @returns {Promise<string>} The chosen action ("decline" when closed).
 */
export async function promptChoice(title, content, buttons) {
  const dialogButtons = buttons.map(b => ({ action: b.action, label: b.label, callback: () => b.action }));
  if (foundry?.applications?.api?.DialogV2) {
    return foundry.applications.api.DialogV2.wait({ window: { title }, content, buttons: dialogButtons });
  }
  return Dialog.wait({
    title, content,
    buttons: Object.fromEntries(buttons.map(b => [b.action, { label: b.label, callback: () => b.action }])),
    default: buttons[0]?.action,
    close: () => 'decline',
  });
}

/**
 * Show a slider input dialog.
 * @returns {Promise<number|null>} The selected number, or null if cancelled.
 */
export async function promptSlider(title, content, inputId, min, max, defaultVal = min, unitLabel = '') {
  const sliderHtml = `${content}
    <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
      <input id="${inputId}" type="range" min="${min}" max="${max}" value="${defaultVal}" style="flex:1">
      <output id="${inputId}_out" style="min-width:2em;text-align:right;font-weight:bold">${defaultVal}</output>
      ${unitLabel ? `<span>${unitLabel}</span>` : ''}
    </div>`;

  function wireSlider(html) {
    const slider = html?.querySelector?.(`#${inputId}`) ?? document.getElementById(inputId);
    const output = html?.querySelector?.(`#${inputId}_out`) ?? document.getElementById(`${inputId}_out`);
    if (slider && output) {
      slider.addEventListener('input', () => { output.textContent = slider.value; });
    }
  }

  if (foundry?.applications?.api?.DialogV2) {
    return foundry.applications.api.DialogV2.prompt({
      window: { title },
      content: sliderHtml,
      ok: {
        label: 'Confirm',
        callback: (_event, button, html) => {
          const el = html?.querySelector?.(`#${inputId}`) ?? button?.form?.elements?.[inputId];
          return Number(el?.value ?? defaultVal);
        },
      },
      render: function () { wireSlider(this.element); },
      rejectClose: false,
    });
  }

  return new Promise((resolve) => {
    new Dialog({
      title,
      content: `<form>${sliderHtml}</form>`,
      buttons: {
        ok: {
          label: 'Confirm',
          callback: (html) => resolve(Number(html.find(`#${inputId}`).val() ?? defaultVal)),
        },
        cancel: { label: 'Cancel', callback: () => resolve(null) },
      },
      default: 'ok',
      close: () => resolve(null),
      render: (html) => wireSlider(html[0] ?? html),
    }).render(true);
  });
}
