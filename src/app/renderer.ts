import CodeMirror from "codemirror";
import "codemirror/mode/xml/xml";
import "codemirror/mode/markdown/markdown";
import { marked } from "marked";
import DOMPurify from "dompurify";

const DEBOUNCE_MS = 120;
const STORAGE_SPLIT = "md_preview_split_pct";
const SPLIT_MIN = 20;
const SPLIT_MAX = 80;

type Layout = "source" | "preview" | "split";

const DEFAULT_MD = ``;

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderMarkdownToHtml(source: string): string {
  let html: string;
  try {
    const parsed = marked.parse(source, { async: false });
    html = typeof parsed === "string" ? parsed : String(parsed);
  } catch {
    html = `<p>${escapeHtml(source)}</p>`;
  }
  return DOMPurify.sanitize(html);
}

let debounceId: ReturnType<typeof setTimeout> | null = null;
let cm: CodeMirror.Editor | null = null;
let splitPercent = loadSplitPercent();

function loadSplitPercent(): number {
  const raw = localStorage.getItem(STORAGE_SPLIT);
  const n = raw === null ? NaN : Number(raw);
  if (!Number.isFinite(n) || n < SPLIT_MIN || n > SPLIT_MAX) return 50;
  return n;
}

function getSourceText(): string {
  if (cm) return cm.getValue();
  const el = document.getElementById("editor");
  return el instanceof HTMLTextAreaElement ? el.value : "";
}

function updatePreview(): void {
  const preview = document.getElementById("preview");
  if (!preview) return;
  preview.innerHTML = renderMarkdownToHtml(getSourceText());
}

function schedulePreviewUpdate(): void {
  if (debounceId !== null) clearTimeout(debounceId);
  debounceId = setTimeout(() => {
    debounceId = null;
    updatePreview();
  }, DEBOUNCE_MS);
}

function getLayoutElements(): {
  workspace: HTMLElement;
  splitter: HTMLElement;
  paneEditor: HTMLElement;
  panePreview: HTMLElement;
  buttons: HTMLButtonElement[];
} | null {
  const workspace = document.getElementById("workspace");
  const splitter = document.getElementById("workspace-splitter");
  const paneEditor = document.getElementById("pane-editor");
  const panePreview = document.getElementById("pane-preview");
  if (!workspace || !splitter || !paneEditor || !panePreview) return null;
  const buttons = Array.from(
    document.querySelectorAll<HTMLButtonElement>(".view-switch .view-switch__btn[data-layout]"),
  );
  if (buttons.length === 0) return null;
  return { workspace, splitter, paneEditor, panePreview, buttons };
}

function applySplitCss(workspace: HTMLElement): void {
  workspace.style.setProperty("--split-editor", `${splitPercent}%`);
}

function syncSplitterAria(splitter: HTMLElement): void {
  splitter.setAttribute("aria-valuenow", String(Math.round(splitPercent)));
}

function setLayout(layout: Layout): void {
  const els = getLayoutElements();
  if (!els) return;
  const { workspace, splitter, paneEditor, panePreview, buttons } = els;

  workspace.dataset.layout = layout;

  for (const btn of buttons) {
    const active = btn.dataset.layout === layout;
    btn.setAttribute("aria-checked", String(active));
    btn.tabIndex = active ? 0 : -1;
  }

  const previewVisible = layout === "preview" || layout === "split";
  const editorVisible = layout === "source" || layout === "split";

  panePreview.toggleAttribute("inert", !previewVisible);
  paneEditor.toggleAttribute("inert", !editorVisible);

  if (layout === "split") {
    applySplitCss(workspace);
    syncSplitterAria(splitter);
  }

  if (previewVisible) updatePreview();
  if (editorVisible) {
    requestAnimationFrame(() => cm?.refresh());
  }
}

function setupViewSwitch(): void {
  const els = getLayoutElements();
  if (!els) return;
  const { workspace, buttons } = els;

  applySplitCss(workspace);

  for (const btn of buttons) {
    const layout = btn.dataset.layout as Layout | undefined;
    if (layout !== "source" && layout !== "preview" && layout !== "split") continue;

    btn.addEventListener("click", () => setLayout(layout));

    btn.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const order: Layout[] = ["source", "split", "preview"];
      const i = order.indexOf(layout);
      const next =
        e.key === "ArrowRight" ? order[(i + 1) % order.length] : order[(i - 1 + order.length) % order.length];
      const nextBtn = buttons.find((b) => b.dataset.layout === next);
      nextBtn?.focus();
      setLayout(next);
    });
  }

  setLayout("source");
}

function setupSplitter(): void {
  const els = getLayoutElements();
  if (!els) return;
  const { workspace, splitter } = els;

  const clampPct = (pct: number): number =>
    Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, pct));

  const setFromClientX = (clientX: number): void => {
    const rect = workspace.getBoundingClientRect();
    if (rect.width <= 0) return;
    const splitterHalf = splitter.getBoundingClientRect().width / 2;
    const x = clientX - rect.left - splitterHalf;
    splitPercent = clampPct((x / rect.width) * 100);
    applySplitCss(workspace);
    syncSplitterAria(splitter);
    cm?.refresh();
  };

  const finishDrag = (): void => {
    document.body.classList.remove("is-split-dragging");
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onUp);
    document.removeEventListener("touchmove", onTouchMove);
    document.removeEventListener("touchend", onUp);
    localStorage.setItem(STORAGE_SPLIT, String(splitPercent));
    cm?.refresh();
  };

  const onMove = (e: MouseEvent): void => {
    setFromClientX(e.clientX);
  };

  const onTouchMove = (e: TouchEvent): void => {
    if (e.touches.length !== 1) return;
    setFromClientX(e.touches[0].clientX);
  };

  const onUp = (): void => {
    finishDrag();
  };

  const startDrag = (clientX: number): void => {
    if (workspace.dataset.layout !== "split") return;
    document.body.classList.add("is-split-dragging");
    setFromClientX(clientX);
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("touchend", onUp);
  };

  splitter.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    startDrag(e.clientX);
  });

  splitter.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    startDrag(e.touches[0].clientX);
  });

  splitter.addEventListener("keydown", (e) => {
    if (workspace.dataset.layout !== "split") return;
    let delta = 0;
    if (e.key === "ArrowLeft") delta = -3;
    else if (e.key === "ArrowRight") delta = 3;
    else return;
    e.preventDefault();
    splitPercent = clampPct(splitPercent + delta);
    applySplitCss(workspace);
    syncSplitterAria(splitter);
    localStorage.setItem(STORAGE_SPLIT, String(splitPercent));
    cm?.refresh();
  });

  window.addEventListener("resize", () => {
    if (workspace.dataset.layout === "split") {
      applySplitCss(workspace);
      requestAnimationFrame(() => cm?.refresh());
    }
  });
}

function initEditor(): void {
  const ta = document.getElementById("editor");
  if (!(ta instanceof HTMLTextAreaElement)) return;
  ta.value = DEFAULT_MD;

  cm = CodeMirror.fromTextArea(ta, {
    mode: "markdown",
    theme: "eclipse",
    lineNumbers: true,
    lineWrapping: true,
    viewportMargin: Infinity,
  });
  cm.on("change", schedulePreviewUpdate);
  cm.refresh();

  updatePreview();
}

function main(): void {
  setupViewSwitch();
  setupSplitter();
  initEditor();
}

main();
