import { tokens } from "@sahm/brand/tokens";

type MermaidModule = typeof import("mermaid").default;

let mermaidPromise: Promise<MermaidModule> | null = null;
let renderQueue: Promise<unknown> = Promise.resolve();
let nextDiagramId = 0;

const getMermaid = (): Promise<MermaidModule> => {
  mermaidPromise ??= import("mermaid").then((mod) => mod.default);
  return mermaidPromise;
};

/**
 * Builds Mermaid's `themeVariables` from Sahm's generated Brand token hex
 * values so Mermaid never sees raw `oklch()` or `var(...)` strings and updates
 * automatically when `DESIGN.md` changes or `.dark` is toggled.
 */
const buildThemeVariables = (isDark: boolean) => {
  const c = tokens.colors;
  const surface = isDark ? c["surface-dark"] : c.surface;
  const surfaceElevated = isDark
    ? c["surface-elevated-dark"]
    : c["surface-elevated"];
  const surfaceMuted = isDark ? c["surface-muted-dark"] : c["surface-muted"];
  const onSurface = isDark ? c["on-surface-dark"] : c["on-surface"];
  const onSurfaceMuted = isDark
    ? c["on-surface-muted-dark"]
    : c["on-surface-muted"];
  const border = isDark ? c["border-dark"] : c.border;
  const primary = isDark ? c["primary-dark"] : c.primary;
  const accent = isDark ? c["accent-dark"] : c.accent;

  return {
    darkMode: isDark,
    background: surfaceElevated,
    mainBkg: accent,
    secondBkg: surfaceMuted,
    tertiaryColor: surface,
    primaryColor: accent,
    primaryTextColor: onSurface,
    primaryBorderColor: primary,
    secondaryColor: surfaceMuted,
    secondaryTextColor: onSurface,
    secondaryBorderColor: border,
    tertiaryTextColor: onSurface,
    tertiaryBorderColor: border,
    lineColor: onSurfaceMuted,
    textColor: onSurface,
    nodeBorder: primary,
    nodeTextColor: onSurface,
    clusterBkg: surfaceMuted,
    clusterBorder: border,
    edgeLabelBackground: surfaceElevated,
    defaultLinkColor: onSurfaceMuted,
    titleColor: onSurface,
    fontFamily: tokens.typography["body-sm"].fontFamily,
    fontSize: `${tokens.typography["body-sm"].fontSize}px`,
  };
};

/**
 * Where Mermaid draws before it hands back the SVG. With nowhere given it draws
 * at the end of `<body>`, in the flow of the page, which makes the page taller
 * for as long as the drawing takes. A fixed box off the screen takes no part in
 * the layout, and is still laid out, which Mermaid needs to measure its labels.
 */
const createDrawingBoard = (): HTMLDivElement => {
  const board = document.createElement("div");

  board.setAttribute("aria-hidden", "true");
  Object.assign(board.style, {
    position: "fixed",
    top: "0",
    insetInlineStart: "-100000px",
    width: "100vw",
    visibility: "hidden",
    pointerEvents: "none",
  });
  document.body.append(board);

  return board;
};

/** Removes any temporary or error elements Mermaid may have left in the DOM. */
const cleanupMermaidArtifacts = (
  diagramId: string,
  board: HTMLElement | null,
) => {
  for (const id of [diagramId, `d${diagramId}`]) {
    document.getElementById(id)?.remove();
  }
  board?.remove();
};

/**
 * Lazily loads Mermaid in the browser and renders a diagram definition to SVG
 * in strict security mode using Sahm's Brand tokens. Returns `null` on invalid
 * syntax or outside the browser, leaving no Mermaid error nodes in the DOM.
 */
export const renderMermaidDiagram = (
  code: string,
  isDark: boolean,
): Promise<string | null> => {
  if (typeof window === "undefined") {
    return Promise.resolve(null);
  }

  const trimmed = code.trim();
  if (!trimmed) {
    return Promise.resolve(null);
  }

  const run = async (): Promise<string | null> => {
    const diagramId = `mermaid-${nextDiagramId}`;
    nextDiagramId += 1;
    let board: HTMLElement | null = null;

    try {
      const mermaid = await getMermaid();

      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        suppressErrorRendering: true,
        theme: "base",
        themeVariables: buildThemeVariables(isDark),
      });

      board = createDrawingBoard();
      const { svg } = await mermaid.render(diagramId, trimmed, board);
      return svg;
    } catch {
      return null;
    } finally {
      cleanupMermaidArtifacts(diagramId, board);
    }
  };

  // Serialize initialize + render so concurrent diagrams never race global config.
  const pending = renderQueue.then(run, run);
  renderQueue = pending.then(
    () => undefined,
    () => undefined,
  );
  return pending;
};
