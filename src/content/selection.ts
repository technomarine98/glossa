export interface SelectionSnapshot {
  text: string;
  getRect: () => DOMRect;
}

type TextField = HTMLInputElement | HTMLTextAreaElement;

export interface SelectionBeforePress {
  page?: Pick<Selection, "anchorNode" | "anchorOffset" | "focusNode" | "focusOffset" | "rangeCount">;
  field?: { element: TextField; start: number | null; end: number | null };
}

function isTextField(target: EventTarget | null): target is TextField {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

export function selectionBeforePress(target: EventTarget | null): SelectionBeforePress | undefined {
  const selection = window.getSelection();
  const page = selection && !selection.isCollapsed ? {
    anchorNode: selection.anchorNode,
    anchorOffset: selection.anchorOffset,
    focusNode: selection.focusNode,
    focusOffset: selection.focusOffset,
    rangeCount: selection.rangeCount,
  } : undefined;
  const field = isTextField(target) ? { element: target, start: target.selectionStart, end: target.selectionEnd } : undefined;
  return page || field ? { page, field } : undefined;
}

function isSensitiveField(element: HTMLInputElement | HTMLTextAreaElement): boolean {
  if (element instanceof HTMLInputElement && ["password", "hidden", "file"].includes(element.type)) {
    return true;
  }
  const autocomplete = element.autocomplete.toLowerCase();
  return autocomplete.includes("password") || autocomplete.includes("cc-") || autocomplete === "one-time-code";
}

function inputSelection(element: TextField, previous?: SelectionBeforePress["field"]): SelectionSnapshot | undefined {
  if (isSensitiveField(element) || element.closest("[data-zen-translate-ignore]")) return undefined;
  const start = element.selectionStart;
  const end = element.selectionEnd;
  if (start === null || end === null || start === end) return undefined;
  if (previous?.element === element && previous.start === start && previous.end === end) return undefined;
  const text = element.value.slice(start, end).trim();
  if (!text) return undefined;
  return { text, getRect: () => element.getBoundingClientRect() };
}

export function captureSelection(target: EventTarget | null, previous?: SelectionBeforePress): SelectionSnapshot | undefined {
  if (isTextField(target)) {
    return inputSelection(target, previous?.field);
  }

  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return undefined;
  const before = previous?.page;
  if (before && before.anchorNode === selection.anchorNode && before.anchorOffset === selection.anchorOffset
    && before.focusNode === selection.focusNode && before.focusOffset === selection.focusOffset
    && before.rangeCount === selection.rangeCount) return undefined;
  const text = selection.toString().trim();
  if (!text) return undefined;
  const range = selection.getRangeAt(0).cloneRange();
  if (range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE) {
    const element = range.commonAncestorContainer as Element;
    if (element.closest("[data-zen-translate-ignore]")) return undefined;
  }

  return {
    text,
    getRect: () => {
      const rect = range.getBoundingClientRect();
      if (rect.width || rect.height) return rect;
      const fallback = range.startContainer.nodeType === Node.ELEMENT_NODE
        ? range.startContainer as Element
        : range.startContainer.parentElement;
      return fallback?.getBoundingClientRect() ?? rect;
    },
  };
}

export function isCompletedKeyboardSelection(event: KeyboardEvent): boolean {
  const navigationKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];
  return event.key === "Shift" || (!event.shiftKey && navigationKeys.includes(event.key));
}
