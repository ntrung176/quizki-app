/**
 * Pure helpers for DevToolsGuard (Admin-only Developer Tools protection).
 */

export const isDevToolsShortcut = (event) => {
    if (!event) return false;
    const key = String(event.key || '').toUpperCase();
    const code = String(event.code || '').toUpperCase();
    const keyCode = Number(event.keyCode || event.which || 0);
    const ctrlOrMeta = Boolean(event.ctrlKey || event.metaKey);
    const shift = Boolean(event.shiftKey);
    const alt = Boolean(event.altKey);

    // F12
    if (key === 'F12' || code === 'F12' || keyCode === 123) {
        return true;
    }

    // Ctrl+Shift+I / J / C / K (Windows/Linux) or Cmd+Option+I / J / C / K (macOS)
    if (['I', 'J', 'C', 'K'].includes(key) && ((event.ctrlKey && shift) || (event.metaKey && (alt || shift)))) {
        return true;
    }

    // Ctrl+U / Cmd+U (View Source)
    if (key === 'U' && ctrlOrMeta && !shift) {
        return true;
    }

    return false;
};

export const isEditableElement = (target) => {
    if (!target || typeof target !== 'object') return false;
    const tag = String(target.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    if (typeof target.closest === 'function' && target.closest('input, textarea, select, [contenteditable="true"]')) {
        return true;
    }
    return false;
};
