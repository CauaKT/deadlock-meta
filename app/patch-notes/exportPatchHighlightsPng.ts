export interface ExportHighlightHero {
  id: number;
  name: string;
  imageUrl?: string | null;
  bgUrl?: string | null;
  rgb?: [number, number, number] | null;
}

export interface ExportHighlightItem {
  className: string;
  name: string;
  imageUrl?: string | null;
  slot: "weapon" | "vitality" | "spirit";
}

export interface ExportHighlightBand {
  kind: "nerf" | "adj" | "buff" | "new";
  title: string;
  heroes: ExportHighlightHero[];
  items: ExportHighlightItem[];
}

export interface ExportPatchHighlightsOptions {
  patchTitle: string;
  dateLabel: string;
  bands: ExportHighlightBand[];
}

async function loadBitmap(url: string): Promise<ImageBitmap | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { mode: "cors", cache: "no-store" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await createImageBitmap(blob);
  } catch {
    return null;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = ctx.measureText(currentLine + " " + word).width;
    if (width < maxWidth) {
      currentLine += " " + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines.slice(0, 2); // Máximo 2 linhas
}

function drawDiagonalStripes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  const gap = 8;
  for (let i = -h; i < w + h; i += gap) {
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
  }
  ctx.stroke();
  ctx.restore();
}

function drawDotGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  const dotGap = 12;
  for (let ix = x; ix < x + w; ix += dotGap) {
    for (let iy = y; iy < y + h; iy += dotGap) {
      ctx.beginPath();
      ctx.arc(ix, iy, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const BAND_COLORS: Record<
  string,
  {
    bg: string;
    stripes: string;
    text: string;
    accent: string;
    border: string;
    glow: string;
  }
> = {
  buff: {
    bg: "#14a872",
    stripes: "#0f8258",
    text: "#ffffff",
    accent: "#ffffff",
    border: "rgba(20, 168, 114, 0.4)",
    glow: "rgba(20, 168, 114, 0.1)",
  },
  nerf: {
    bg: "#c23a54",
    stripes: "#9c2e43",
    text: "#ffffff",
    accent: "#ffffff",
    border: "rgba(194, 58, 84, 0.4)",
    glow: "rgba(194, 58, 84, 0.1)",
  },
  adj: {
    bg: "#e2a23f",
    stripes: "#c28b36",
    text: "#000000",
    accent: "#000000",
    border: "rgba(226, 162, 63, 0.4)",
    glow: "rgba(226, 162, 63, 0.1)",
  },
  new: {
    bg: "#f59e0b",
    stripes: "#d97706",
    text: "#000000",
    accent: "#000000",
    border: "rgba(245, 158, 11, 0.4)",
    glow: "rgba(245, 158, 11, 0.1)",
  },
};

const SLOT_ACCENTS: Record<string, string> = {
  weapon: "#e2a23f",
  vitality: "#8fc43a",
  spirit: "#c79af0",
};

function drawBandIcon(
  ctx: CanvasRenderingContext2D,
  kind: string,
  x: number,
  y: number,
  size: number,
) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === "buff") {
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size, size);
    ctx.lineTo(0, size);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "nerf") {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(size / 2, size);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "adj") {
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    // Top arrow
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.lineTo(size, size * 0.35);
    ctx.moveTo(size * 0.7, size * 0.1);
    ctx.lineTo(size, size * 0.35);
    ctx.lineTo(size * 0.7, size * 0.6);
    ctx.stroke();
    // Bottom arrow
    ctx.beginPath();
    ctx.moveTo(size, size * 0.75);
    ctx.lineTo(0, size * 0.75);
    ctx.moveTo(size * 0.3, size * 0.5);
    ctx.lineTo(0, size * 0.75);
    ctx.lineTo(size * 0.3, size * 1.0);
    ctx.stroke();
  } else if (kind === "new") {
    ctx.beginPath();
    const cx = size / 2;
    const cy = size / 2;
    ctx.moveTo(cx, 0);
    ctx.lineTo(size, cy);
    ctx.lineTo(cx, size);
    ctx.lineTo(0, cy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export async function exportPatchHighlightsToPng(
  options: ExportPatchHighlightsOptions,
): Promise<void> {
  // Garantir que fontes estejam carregadas
  if (typeof document !== "undefined") {
    await document.fonts.ready;
  }

  const WIDTH = 1200;
  const PADDING = 48;
  const HEADER_H = 100;
  const GRID_GAP = 12;
  const CHIP_SIZE = 92;
  const CHIP_NAME_H = 34;
  const FULL_CHIP_H = CHIP_SIZE + CHIP_NAME_H;

  const validBands = options.bands.filter(
    (b) => b.heroes.length > 0 || b.items.length > 0,
  );
  if (validBands.length === 0) return;

  const uniqueUrls = Array.from(
    new Set([
      ...validBands.flatMap((b) => b.heroes.map((h) => h.imageUrl)),
      ...validBands.flatMap((b) => b.heroes.map((h) => h.bgUrl)),
      ...validBands.flatMap((b) => b.items.map((i) => i.imageUrl)),
    ]),
  ).filter(Boolean) as string[];

  const bitmaps = new Map<string, ImageBitmap | null>();
  await Promise.all(
    uniqueUrls.map(async (url) => {
      bitmaps.set(url, await loadBitmap(url));
    }),
  );

  let contentHeight = 0;
  const bandLayouts = validBands.map((band) => {
    const hasBoth = band.heroes.length > 0 && band.items.length > 0;
    let heroRows = 0;
    let itemRows = 0;

    if (hasBoth) {
      heroRows = Math.ceil(band.heroes.length / 5);
      itemRows = Math.ceil(band.items.length / 3);
    } else if (band.heroes.length > 0) {
      heroRows = Math.ceil(band.heroes.length / 8);
    } else {
      itemRows = Math.ceil(band.items.length / 8);
    }

    const rows = Math.max(heroRows, itemRows);
    const bandH = 44 + rows * FULL_CHIP_H + (rows - 1) * GRID_GAP + 36;
    contentHeight += bandH + 20;
    return { band, heroRows, itemRows, hasBoth, bandH, rows };
  });

  const totalHeight = PADDING + HEADER_H + contentHeight + PADDING - 20;

  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * scale;
  canvas.height = totalHeight * scale;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador.");
  ctx.scale(scale, scale);

  // Background principal
  ctx.fillStyle = "#070707";
  ctx.fillRect(0, 0, WIDTH, totalHeight);

  // Adiciona o grid de pontos no fundo todo
  drawDotGrid(ctx, 0, 0, WIDTH, totalHeight);

  // Título e Logo
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const cleanTitle = options.patchTitle.replace(/\s*[-–—]\s*\d{1,2}\/\d{1,2}\/\d{4}\s*$/, "").trim() || "Destaques do Patch";
  ctx.fillStyle = "#f4efe6";
  ctx.font = "900 48px 'Valve Occult', system-ui, sans-serif";
  ctx.fillText(cleanTitle.toUpperCase(), PADDING, PADDING);

  if (options.dateLabel) {
    ctx.fillStyle = "#a3a3a3";
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillText(options.dateLabel, PADDING, PADDING + 58);
  }

  ctx.textAlign = "right";
  ctx.fillStyle = "#f59e0b";
  ctx.font = "900 24px 'Valve Occult', system-ui, sans-serif";
  ctx.fillText("LOCKPRO", WIDTH - PADDING, PADDING + 8);
  ctx.fillStyle = "#737373";
  ctx.font = "600 12px system-ui, sans-serif";
  ctx.fillText("lockpro.vercel.app", WIDTH - PADDING, PADDING + 38);

  let cursorY = PADDING + HEADER_H;
  const boardX = PADDING;
  const boardW = WIDTH - PADDING * 2;

  ctx.textAlign = "left"; // Reset fix

  for (const { band, hasBoth, bandH } of bandLayouts) {
    const meta = BAND_COLORS[band.kind] ?? BAND_COLORS.adj;

    ctx.save();
    // Card da Banda
    drawRoundedRect(ctx, boardX, cursorY, boardW, bandH, 4);
    ctx.fillStyle = "#0c0c0c";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();

    // Header da Banda com Listras
    ctx.fillStyle = meta.bg;
    ctx.fillRect(boardX, cursorY, boardW, 40);
    drawDiagonalStripes(ctx, boardX, cursorY, boardW, 40, meta.stripes);

    // Borda inferior do header
    ctx.strokeStyle = "rgba(0,0,0,0.15)";
    ctx.beginPath();
    ctx.moveTo(boardX, cursorY + 40);
    ctx.lineTo(boardX + boardW, cursorY + 40);
    ctx.stroke();

    // Texto do Header
    ctx.fillStyle = meta.text;
    ctx.font = "900 16px 'Valve Occult', system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(band.title.toUpperCase(), boardX + 42, cursorY + 21);
    
    // Ícone do Header
    ctx.fillStyle = meta.accent;
    ctx.strokeStyle = meta.accent;
    drawBandIcon(ctx, band.kind, boardX + 16, cursorY + 13, 14);

    const innerY = cursorY + 40 + 20;
    const heroColW = hasBoth ? (boardW * 6) / 10 : boardW;
    const itemColW = hasBoth ? (boardW * 4) / 10 : boardW;

    // Coluna de itens escurecida com padrão
    if (hasBoth) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(boardX + heroColW, cursorY + 40, itemColW, bandH - 40);
      
      // Divisória vertical
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.beginPath();
      ctx.moveTo(boardX + heroColW, cursorY + 40);
      ctx.lineTo(boardX + heroColW, cursorY + bandH);
      ctx.stroke();

      // Padrão de pontos na coluna de itens também, mas mais sutil
      drawDotGrid(ctx, boardX + heroColW, cursorY + 40, itemColW, bandH - 40);
    }

    // Render Heróis
    if (band.heroes.length > 0) {
      const hCols = hasBoth ? 5 : 8;
      const hPadding = (heroColW - (hCols * CHIP_SIZE + (hCols - 1) * GRID_GAP)) / 2;
      
      band.heroes.forEach((hero, i) => {
        const col = i % hCols;
        const row = Math.floor(i / hCols);
        const x = boardX + hPadding + col * (CHIP_SIZE + GRID_GAP);
        const y = innerY + row * (FULL_CHIP_H + GRID_GAP);

        const heroRgb = hero.rgb
          ? `${hero.rgb[0]}, ${hero.rgb[1]}, ${hero.rgb[2]}`
          : "105, 231, 153";

        ctx.save();
        // Card do herói
        drawRoundedRect(ctx, x, y, CHIP_SIZE, CHIP_SIZE, 4);
        ctx.fillStyle = "#151515";
        ctx.fill();
        ctx.strokeStyle = `rgba(${heroRgb}, 0.5)`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.clip();

        // Background do herói
        const bgBmp = hero.bgUrl ? bitmaps.get(hero.bgUrl) : null;
        if (bgBmp) {
          ctx.globalAlpha = 0.4;
          ctx.drawImage(bgBmp, x, y, CHIP_SIZE, CHIP_SIZE);
          ctx.globalAlpha = 1;
        }

        // Retrato
        const bmp = hero.imageUrl ? bitmaps.get(hero.imageUrl) : null;
        if (bmp) {
          const imgAspect = bmp.width / bmp.height;
          let sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
          if (imgAspect > 1) { sw = bmp.height; sx = (bmp.width - sw) / 2; }
          else if (imgAspect < 1) { sh = bmp.width; sy = (bmp.height - sh) / 2; }
          ctx.drawImage(bmp, sx, sy, sw, sh, x, y, CHIP_SIZE, CHIP_SIZE);
        }
        ctx.restore();

        // Nome do herói abaixo
        ctx.fillStyle = "#f4efe6";
        ctx.font = "700 11.5px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        const lines = wrapTextLines(ctx, hero.name, CHIP_SIZE + 4);
        lines.forEach((line, li) => {
          ctx.fillText(line, x + CHIP_SIZE / 2, y + CHIP_SIZE + 6 + li * 13);
        });
      });
    }


    // Render Itens
    if (band.items.length > 0) {
      const iCols = hasBoth ? 3 : 8;
      const startX = hasBoth ? boardX + heroColW : boardX;
      const iPadding = (itemColW - (iCols * CHIP_SIZE + (iCols - 1) * GRID_GAP)) / 2;

      band.items.forEach((item, i) => {
        const col = i % iCols;
        const row = Math.floor(i / iCols);
        const x = startX + iPadding + col * (CHIP_SIZE + GRID_GAP);
        const y = innerY + row * (FULL_CHIP_H + GRID_GAP);

        const slotColor = SLOT_ACCENTS[item.slot] ?? "#e2a23f";

        ctx.save();
        drawRoundedRect(ctx, x, y, CHIP_SIZE, CHIP_SIZE, 4);
        ctx.fillStyle = "#151515";
        ctx.fill();
        ctx.strokeStyle = slotColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.clip();

        const bmp = item.imageUrl ? bitmaps.get(item.imageUrl) : null;
        if (bmp) {
          ctx.drawImage(bmp, x, y, CHIP_SIZE, CHIP_SIZE);
        }
        ctx.restore();

        // Nome do item abaixo
        ctx.fillStyle = "#f4efe6";
        ctx.font = "700 11.5px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        const lines = wrapTextLines(ctx, item.name, CHIP_SIZE + 4);
        lines.forEach((line, li) => {
          ctx.fillText(line, x + CHIP_SIZE / 2, y + CHIP_SIZE + 6 + li * 13);
        });
      });
    }

    ctx.restore();
    cursorY += bandH + 20;
  }

  bitmaps.forEach((bmp) => bmp?.close());

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("Não foi possível gerar a imagem PNG dos destaques.");

  const slug =
    cleanTitle
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "patch-destaques";

  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = downloadUrl;
  a.download = `${slug}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(downloadUrl);
}


