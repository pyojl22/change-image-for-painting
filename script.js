const imageInput = document.getElementById("imageInput");
const generateBtn = document.getElementById("generateBtn");
const difficultySelect = document.getElementById("difficulty");
const fitA4Check = document.getElementById("fitA4");
const inkSaveCheck = document.getElementById("inkSave");
const subjectPriorityCheck = document.getElementById("subjectPriority");
const edgeSensitivity = document.getElementById("edgeSensitivity");
const edgeSensitivityLabel = document.getElementById("edgeSensitivityLabel");
const curveEnhanceCheck = document.getElementById("curveEnhance");
const curveEnhanceStrength = document.getElementById("curveEnhanceStrength");
const shadowAsBgCheck = document.getElementById("shadowAsBg");
const transparentTextCheck = document.getElementById("transparentText");
const transparentTextStrength = document.getElementById("transparentTextStrength");
const statusText = document.getElementById("status");

const downloadPngBtn = document.getElementById("downloadPngBtn");
const downloadJpgBtn = document.getElementById("downloadJpgBtn");
const downloadPdfBtn = document.getElementById("downloadPdfBtn");

const startArBtn = document.getElementById("startArBtn");
const stopArBtn = document.getElementById("stopArBtn");
const arVideo = document.getElementById("arVideo");
const arOverlay = document.getElementById("arOverlay");
const arScale = document.getElementById("arScale");
const arX = document.getElementById("arX");
const arY = document.getElementById("arY");
const arOpacity = document.getElementById("arOpacity");

const canvas = document.getElementById("previewCanvas");
const ctx = canvas.getContext("2d");
const arCtx = arOverlay.getContext("2d");

let selectedImage = null;
let generatedOnce = false;
let arStream = null;
let arRafId = null;

imageInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      selectedImage = img;
      generatedOnce = false;
      drawPlaceholder();
      statusText.textContent = "이미지가 준비되었습니다. 생성하기를 눌러 결과물을 만드세요.";
      setDownloadButtonsState(false);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
});

generateBtn.addEventListener("click", () => {
  if (!selectedImage) {
    statusText.textContent = "먼저 이미지를 업로드해주세요.";
    return;
  }
  const mode = getMode();
  const difficulty = difficultySelect.value;
  const inkSave = inkSaveCheck.checked;
  const fitA4 = fitA4Check.checked;
  const subjectPriority = subjectPriorityCheck.checked;
  const curveEnhance = curveEnhanceCheck.checked;
  const curveStrength = Number(curveEnhanceStrength.value);
  const shadowAsBg = shadowAsBgCheck.checked;
  const transparentText = transparentTextCheck.checked;
  const transparentStrength = Number(transparentTextStrength.value);
  clearCanvas();
  if (mode === "papertoy") {
    renderPaperToyNet(selectedImage, difficulty, inkSave, fitA4);
  } else {
    renderColoringPageWithEdges(
      selectedImage,
      difficulty,
      fitA4,
      Number(edgeSensitivity.value),
      subjectPriority,
      curveEnhance,
      curveStrength,
      shadowAsBg,
      transparentText,
      transparentStrength
    );
  }
  generatedOnce = true;
  setDownloadButtonsState(true);
  statusText.textContent = `생성 완료: ${mode === "papertoy" ? "3D 연결형 전개도" : "윤곽선 컬러링 도안"}`;
});

downloadPngBtn.addEventListener("click", () => {
  if (generatedOnce) downloadCanvas("image/png", "playcraft-output.png");
});
downloadJpgBtn.addEventListener("click", () => {
  if (generatedOnce) downloadCanvas("image/jpeg", "playcraft-output.jpeg");
});
downloadPdfBtn.addEventListener("click", () => {
  if (generatedOnce) printCanvasAsPdf();
});

startArBtn.addEventListener("click", startArPreview);
stopArBtn.addEventListener("click", stopArPreview);
edgeSensitivity.addEventListener("input", () => {
  updateEdgeSensitivityLabel();
  scheduleAutoPreviewRender();
});
curveEnhanceStrength.addEventListener("input", scheduleAutoPreviewRender);
transparentTextStrength.addEventListener("input", scheduleAutoPreviewRender);

let autoPreviewTimer = null;
function scheduleAutoPreviewRender() {
  if (!selectedImage) return;
  if (autoPreviewTimer) clearTimeout(autoPreviewTimer);
  autoPreviewTimer = setTimeout(() => {
    autoPreviewTimer = null;
    renderPreviewFromCurrentControls();
  }, 120);
}

function renderPreviewFromCurrentControls() {
  if (!selectedImage) return;

  const mode = getMode();
  const difficulty = difficultySelect.value;
  const inkSave = inkSaveCheck.checked;
  const fitA4 = fitA4Check.checked;
  const subjectPriority = subjectPriorityCheck.checked;
  const curveEnhance = curveEnhanceCheck.checked;
  const curveStrength = Number(curveEnhanceStrength.value);
  const shadowAsBg = shadowAsBgCheck.checked;
  const transparentText = transparentTextCheck.checked;
  const transparentStrength = Number(transparentTextStrength.value);

  clearCanvas();
  if (mode === "papertoy") {
    renderPaperToyNet(selectedImage, difficulty, inkSave, fitA4);
  } else {
    renderColoringPageWithEdges(
      selectedImage,
      difficulty,
      fitA4,
      Number(edgeSensitivity.value),
      subjectPriority,
      curveEnhance,
      curveStrength,
      shadowAsBg,
      transparentText,
      transparentStrength
    );
  }

  generatedOnce = true;
  setDownloadButtonsState(true);
  statusText.textContent = `미리보기 업데이트: ${
    mode === "papertoy" ? "3D 연결형 전개도" : "윤곽선 컬러링 도안"
  }`;
}

function getMode() {
  const modeInput = document.querySelector('input[name="mode"]:checked');
  return modeInput ? modeInput.value : "papertoy";
}

function setDownloadButtonsState(enabled) {
  downloadPngBtn.disabled = !enabled;
  downloadJpgBtn.disabled = !enabled;
  downloadPdfBtn.disabled = !enabled;
}

function clearCanvas() {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawPlaceholder() {
  clearCanvas();
  ctx.fillStyle = "#f6f8ff";
  ctx.fillRect(20, 20, canvas.width - 40, canvas.height - 40);
  ctx.strokeStyle = "#b8c8f5";
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);
  ctx.setLineDash([]);
  ctx.fillStyle = "#6b7da9";
  ctx.font = "bold 34px Segoe UI";
  ctx.textAlign = "center";
  ctx.fillText("PlayCraft 미리보기", canvas.width / 2, canvas.height / 2 - 20);
  ctx.font = "24px Segoe UI";
  ctx.fillText("생성하기를 누르면 도안이 표시됩니다.", canvas.width / 2, canvas.height / 2 + 30);
}

function drawImageCover(targetCtx, img, x, y, w, h, grayscale = false) {
  const imgRatio = img.width / img.height;
  const areaRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;
  if (imgRatio > areaRatio) {
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }
  targetCtx.save();
  if (grayscale) targetCtx.filter = "grayscale(100%) contrast(120%)";
  targetCtx.drawImage(img, offsetX, offsetY, drawW, drawH);
  targetCtx.restore();
}

function drawImageContain(targetCtx, img, x, y, w, h, grayscale = false) {
  const imgRatio = img.width / img.height;
  const areaRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > areaRatio) {
    // 이미지가 더 가로로 긴 경우: 폭을 맞추고 높이를 줄임
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y + (h - drawH) / 2;
  } else {
    // 이미지가 더 세로로 긴 경우: 높이를 맞추고 폭을 줄임
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x + (w - drawW) / 2;
  }

  targetCtx.save();
  if (grayscale) targetCtx.filter = "grayscale(100%) contrast(120%)";
  targetCtx.drawImage(img, offsetX, offsetY, drawW, drawH);
  targetCtx.restore();
}

function renderPaperToyNet(img, difficulty, inkSave, fitA4) {
  const margin = fitA4 ? 72 : 32;
  const areaW = canvas.width - margin * 2;
  const areaH = canvas.height - margin * 2;
  const size = Math.min(areaW / 4.2, areaH / 5.5);
  const startX = margin + (areaW - size * 3) / 2;
  const startY = margin + 120;
  const tab = size * 0.16;

  const cells = [
    { id: 1, col: 1, row: 1 },
    { id: 2, col: 0, row: 1 },
    { id: 3, col: 2, row: 1 },
    { id: 4, col: 1, row: 0 },
    { id: 5, col: 1, row: 2 },
    { id: 6, col: 1, row: 3 }
  ];
  if (difficulty === "hard") {
    cells.push({ id: 7, col: 0, row: 0 }, { id: 8, col: 2, row: 0 });
  }
  if (difficulty === "easy") {
    cells.pop();
  }

  ctx.fillStyle = "#fff";
  ctx.fillRect(margin, margin, areaW, areaH);
  ctx.strokeStyle = "#1f2a44";
  ctx.lineWidth = 2;
  ctx.strokeRect(margin, margin, areaW, areaH);
  ctx.fillStyle = "#1f2a44";
  ctx.font = "bold 28px Segoe UI";
  ctx.textAlign = "left";
  ctx.fillText("3D 페이퍼토이 연결형 전개도", margin + 16, margin + 44);
  ctx.font = "18px Segoe UI";
  ctx.fillText("점선은 접는 선, 바깥 탭은 접착 면입니다.", margin + 16, margin + 74);

  for (const cell of cells) {
    const x = startX + cell.col * size;
    const y = startY + cell.row * size;
    drawImageCover(ctx, img, x + 2, y + 2, size - 4, size - 4, inkSave);
    ctx.strokeStyle = "#1f2a44";
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.strokeRect(x, y, size, size);
    ctx.fillStyle = "rgba(255,255,255,0.86)";
    ctx.fillRect(x + 8, y + 8, 46, 28);
    ctx.fillStyle = "#1f2a44";
    ctx.font = "bold 17px Segoe UI";
    ctx.fillText(String(cell.id), x + 24, y + 27);
    drawGlueTabs(x, y, size, tab);
  }
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = "#4a5f96";
  for (const cell of cells) {
    const x = startX + cell.col * size;
    const y = startY + cell.row * size;
    ctx.strokeRect(x + 7, y + 7, size - 14, size - 14);
  }
  ctx.setLineDash([]);
}

function drawGlueTabs(x, y, size, tab) {
  ctx.save();
  ctx.strokeStyle = "#7a8dbf";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - tab, y + tab);
  ctx.lineTo(x, y + size * 0.36);
  ctx.moveTo(x + size, y);
  ctx.lineTo(x + size + tab, y + tab);
  ctx.lineTo(x + size, y + size * 0.36);
  ctx.moveTo(x, y + size);
  ctx.lineTo(x - tab, y + size - tab);
  ctx.lineTo(x, y + size * 0.66);
  ctx.moveTo(x + size, y + size);
  ctx.lineTo(x + size + tab, y + size - tab);
  ctx.lineTo(x + size, y + size * 0.66);
  ctx.stroke();
  ctx.restore();
}

function renderColoringPageWithEdges(
  img,
  difficulty,
  fitA4,
  sensitivity,
  subjectPriority,
  curveEnhance,
  curveStrength,
  shadowAsBg,
  transparentText,
  transparentStrength
) {
  const margin = fitA4 ? 70 : 30;
  const drawW = canvas.width - margin * 2;
  const drawH = canvas.height - margin * 2;
  ctx.fillStyle = "#fff";
  ctx.fillRect(margin, margin, drawW, drawH);
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(margin, margin, drawW, drawH);

  const offscreen = document.createElement("canvas");
  offscreen.width = drawW - 20;
  offscreen.height = drawH - 120;
  const offCtx = offscreen.getContext("2d");
  offCtx.fillStyle = "#ffffff";
  offCtx.fillRect(0, 0, offscreen.width, offscreen.height);
  drawImageContain(offCtx, img, 0, 0, offscreen.width, offscreen.height, true);
  let src = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
  if (subjectPriority) {
    src = suppressBackgroundByBorderColor(src, offscreen.width, offscreen.height, {
      shadowAsBg
    });
  }
  const edge = sobelEdge(
    src,
    offscreen.width,
    offscreen.height,
    difficultyThreshold(difficulty),
    sensitivity,
    {
      curveEnhance,
      curveDelta: curveEnhance
        ? (difficulty === "easy" ? 22 : difficulty === "medium" ? 16 : 12) *
          (Math.max(0, Math.min(100, curveStrength)) / 100)
        : 0
    }
  );
  if (transparentText) {
    applyTransparentTextLogos(edge, src, offscreen.width, offscreen.height, transparentStrength);
  }
  ctx.putImageData(edge, margin + 10, margin + 90);

  ctx.fillStyle = "#000";
  ctx.textAlign = "left";
  ctx.font = "bold 28px Segoe UI";
  ctx.fillText("컬러링북 도안 (윤곽선 강화)", margin + 16, margin + 44);
  ctx.font = "18px Segoe UI";
  ctx.fillText(`난이도: ${difficultyText(difficulty)}`, margin + 16, margin + 70);
}

function suppressBackgroundByBorderColor(imageData, width, height, options) {
  const shadowAsBg = options && options.shadowAsBg;
  const data = imageData.data;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  let sumLum = 0;
  let sumSat = 0;

  function addPixelAt(x, y) {
    const idx = (y * width + x) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    sumR += r;
    sumG += g;
    sumB += b;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    sumLum += lum;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max > 0 ? (max - min) / max : 0;
    sumSat += sat;
    count += 1;
  }

  for (let x = 0; x < width; x += 1) {
    addPixelAt(x, 0);
    addPixelAt(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    addPixelAt(0, y);
    addPixelAt(width - 1, y);
  }

  const bgR = sumR / Math.max(1, count);
  const bgG = sumG / Math.max(1, count);
  const bgB = sumB / Math.max(1, count);
  const bgLum = sumLum / Math.max(1, count);
  const bgSat = sumSat / Math.max(1, count);

  let distSum = 0;
  let distSqSum = 0;
  let pxCount = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const dr = data[idx] - bgR;
      const dg = data[idx + 1] - bgG;
      const db = data[idx + 2] - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      distSum += dist;
      distSqSum += dist * dist;
      pxCount += 1;
    }
  }

  const distMean = distSum / Math.max(1, pxCount);
  const distVar = Math.max(0, distSqSum / Math.max(1, pxCount) - distMean * distMean);
  const distStd = Math.sqrt(distVar);
  const bgThreshold = Math.max(8, Math.min(64, distMean * 0.45 + distStd * 0.35));

  const out = new ImageData(width, height);
  const outData = out.data;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const dr = r - bgR;
      const dg = g - bgG;
      const db = b - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max > 0 ? (max - min) / max : 0;

      const shadowCondition =
        shadowAsBg &&
        lum < bgLum * 0.92 &&
        lum > 40 &&
        sat < Math.max(0.18, bgSat * 1.35) &&
        dist < bgThreshold * 1.9;

      if (dist < bgThreshold || shadowCondition) {
        outData[idx] = 255;
        outData[idx + 1] = 255;
        outData[idx + 2] = 255;
      } else {
        outData[idx] = r;
        outData[idx + 1] = g;
        outData[idx + 2] = b;
      }
      outData[idx + 3] = 255;
    }
  }
  return out;
}

function sobelEdge(imageData, width, height, baseThreshold, sensitivity, options) {
  const curveEnhance = options && options.curveEnhance;
  const curveDelta = options && typeof options.curveDelta === "number" ? options.curveDelta : 0;
  const gray = new Float32Array(width * height);
  const d = imageData.data;
  for (let i = 0; i < width * height; i += 1) {
    const idx = i * 4;
    gray[i] = d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114;
  }

  const magMap = new Float32Array(width * height);
  let magSum = 0;
  let magSumSq = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      const gx =
        -gray[i - width - 1] +
        gray[i - width + 1] +
        -2 * gray[i - 1] +
        2 * gray[i + 1] +
        -gray[i + width - 1] +
        gray[i + width + 1];
      const gy =
        -gray[i - width - 1] -
        2 * gray[i - width] -
        gray[i - width + 1] +
        gray[i + width - 1] +
        2 * gray[i + width] +
        gray[i + width + 1];
      const mag = Math.sqrt(gx * gx + gy * gy);
      magMap[i] = mag;
      magSum += mag;
      magSumSq += mag * mag;
      count += 1;
    }
  }

  const mean = magSum / Math.max(1, count);
  const variance = Math.max(0, magSumSq / Math.max(1, count) - mean * mean);
  const std = Math.sqrt(variance);
  const adaptiveThreshold = Math.max(
    28,
    Math.min(220, baseThreshold * 0.55 + mean * 0.3 + std * 0.2 - sensitivity)
  );

  const curveThreshold = curveEnhance ? Math.max(12, adaptiveThreshold - curveDelta) : adaptiveThreshold;

  const out = new ImageData(width, height);
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      const m = magMap[i];
      const strong = m > adaptiveThreshold;
      const weakEnough = m > curveThreshold;

      let neighborStrong = false;
      if (weakEnough && !strong && curveEnhance) {
        // 곡선/완만한 경계는 약할 수 있어서, 인접한 강한 경계가 있으면 살려줍니다.
        if (magMap[i - 1] > adaptiveThreshold) neighborStrong = true;
        else if (magMap[i + 1] > adaptiveThreshold) neighborStrong = true;
        else if (magMap[i - width] > adaptiveThreshold) neighborStrong = true;
        else if (magMap[i + width] > adaptiveThreshold) neighborStrong = true;
        else if (magMap[i - width - 1] > adaptiveThreshold) neighborStrong = true;
        else if (magMap[i - width + 1] > adaptiveThreshold) neighborStrong = true;
        else if (magMap[i + width - 1] > adaptiveThreshold) neighborStrong = true;
        else if (magMap[i + width + 1] > adaptiveThreshold) neighborStrong = true;
      }

      const edge = strong || neighborStrong ? 0 : 255;
      const o = i * 4;
      out.data[o] = edge;
      out.data[o + 1] = edge;
      out.data[o + 2] = edge;
      out.data[o + 3] = 255;
    }
  }

  return dilateBlackEdges(out, width, height);
}

function dilateBlackEdges(imageData, width, height) {
  const result = new ImageData(width, height);
  for (let i = 0; i < imageData.data.length; i += 4) {
    result.data[i] = 255;
    result.data[i + 1] = 255;
    result.data[i + 2] = 255;
    result.data[i + 3] = 255;
  }
  const src = imageData.data;
  const dst = result.data;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      let hasEdge = false;
      for (let oy = -1; oy <= 1 && !hasEdge; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const idx = ((y + oy) * width + (x + ox)) * 4;
          if (src[idx] < 30) {
            hasEdge = true;
            break;
          }
        }
      }
      if (hasEdge) {
        const o = (y * width + x) * 4;
        dst[o] = 0;
        dst[o + 1] = 0;
        dst[o + 2] = 0;
      }
    }
  }
  return result;
}

function applyTransparentTextLogos(edgeImageData, srcImageData, width, height, strength) {
  // 로고/상업 글자/숫자처럼 "얇고 진한 선이 흰 배경 위에" 있는 경우를 휴리스틱으로 찾아
  // 해당 영역의 알파를 0으로 만들어 '투명' 효과를 제공합니다.
  const edgeData = edgeImageData.data;
  const srcData = srcImageData.data;

  const t = Math.max(0, Math.min(100, strength || 0)) / 100;

  const w1 = width + 1;
  const integral = new Float32Array(w1 * (height + 1));

  // 누적합으로 지역 평균(luma)을 빠르게 계산
  for (let y = 1; y <= height; y += 1) {
    let rowSum = 0;
    for (let x = 1; x <= width; x += 1) {
      const px = x - 1;
      const py = y - 1;
      const i = py * width + px;
      const idx = i * 4;
      const lum = srcData[idx] * 0.299 + srcData[idx + 1] * 0.587 + srcData[idx + 2] * 0.114;
      rowSum += lum;
      const ii = y * w1 + x;
      integral[ii] = integral[ii - w1] + rowSum;
    }
  }

  function windowMean(x, y, r) {
    const x0 = Math.max(0, x - r);
    const y0 = Math.max(0, y - r);
    const x1 = Math.min(width - 1, x + r);
    const y1 = Math.min(height - 1, y + r);
    const A = r * 2 + 1;
    const B = r * 2 + 1;
    const area = (x1 - x0 + 1) * (y1 - y0 + 1);
    if (area <= 0) return 0;
    const sum =
      integral[(y1 + 1) * w1 + (x1 + 1)] -
      integral[y0 * w1 + (x1 + 1)] -
      integral[(y1 + 1) * w1 + x0] +
      integral[y0 * w1 + x0];
    return sum / area;
  }

  // 강도가 높을수록 "더 많은" 후보를 제거하도록 임계값을 완화
  const lumThreshold = 110 + 65 * t; // 110 -> 175
  const satThreshold = 0.22 + 0.16 * t; // 0.22 -> 0.38
  const localMeanThreshold = 230 - 45 * t; // 230 -> 185
  const meanR = 4 + 4 * t; // 4 -> 8
  const wipeR = 1 + Math.floor(3 * t); // 1 -> 4

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      const o = i * 4;

      // edgeImageData는 검은 선이 0, 나머지는 255
      if (edgeData[o] > 40) continue; // 흰/배경

      const idx = o;
      const r0 = srcData[idx];
      const g0 = srcData[idx + 1];
      const b0 = srcData[idx + 2];
      const lum = r0 * 0.299 + g0 * 0.587 + b0 * 0.114;
      if (lum > lumThreshold) continue;

      const max = Math.max(r0, g0, b0);
      const min = Math.min(r0, g0, b0);
      const sat = max > 0 ? (max - min) / max : 0;
      if (sat > satThreshold) continue;

      const mean = windowMean(x, y, meanR);
      if (mean < localMeanThreshold) continue;

      // 주변까지 지워서 글자/숫자가 완전히 사라지도록
      for (let oy = -wipeR; oy <= wipeR; oy += 1) {
        for (let ox = -wipeR; ox <= wipeR; ox += 1) {
          const nx = x + ox;
          const ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const ni = ny * width + nx;
          const no = ni * 4;
          edgeData[no + 3] = 0; // transparent
          edgeData[no] = 255;
          edgeData[no + 1] = 255;
          edgeData[no + 2] = 255;
        }
      }
    }
  }
}

function difficultyThreshold(diff) {
  if (diff === "easy") return 160;
  if (diff === "medium") return 120;
  return 90;
}

function difficultyText(diff) {
  if (diff === "easy") return "쉬움";
  if (diff === "medium") return "보통";
  return "어려움";
}

function updateEdgeSensitivityLabel() {
  const v = Number(edgeSensitivity.value);
  if (v === 0) {
    edgeSensitivityLabel.textContent = "기본";
  } else if (v > 0) {
    edgeSensitivityLabel.textContent = `민감 +${v}`;
  } else {
    edgeSensitivityLabel.textContent = `민감 ${v}`;
  }
}

function downloadCanvas(type, fileName) {
  const link = document.createElement("a");
  link.href = canvas.toDataURL(type, 0.95);
  link.download = fileName;
  link.click();
}

function printCanvasAsPdf() {
  const imgUrl = canvas.toDataURL("image/png");
  const popup = window.open("", "_blank");
  if (!popup) {
    statusText.textContent = "팝업 차단으로 PDF 저장 창을 열지 못했습니다.";
    return;
  }
  popup.document.write(
    `<html><head><title>PlayCraft PDF</title><style>body{margin:0;display:flex;justify-content:center}img{width:100%;max-width:900px;}</style></head><body><img src="${imgUrl}" alt="preview" onload="window.print();window.close();" /></body></html>`
  );
  popup.document.close();
}

async function startArPreview() {
  if (!selectedImage) {
    statusText.textContent = "AR 미리보기를 위해 먼저 이미지를 업로드해주세요.";
    return;
  }
  if (arStream) return;
  try {
    arStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    arVideo.srcObject = arStream;
    startArBtn.disabled = true;
    stopArBtn.disabled = false;
    runArLoop();
    statusText.textContent = "AR 미리보기가 시작되었습니다. 슬라이더로 위치를 조정하세요.";
  } catch (err) {
    statusText.textContent = "카메라 접근 권한이 필요합니다.";
  }
}

function runArLoop() {
  arCtx.clearRect(0, 0, arOverlay.width, arOverlay.height);
  arCtx.fillStyle = "#fff";
  arCtx.fillRect(0, 0, arOverlay.width, arOverlay.height);
  if (selectedImage) {
    const scale = Number(arScale.value);
    const dx = Number(arX.value);
    const dy = Number(arY.value);
    const op = Number(arOpacity.value);
    const baseW = arOverlay.width * scale;
    const baseH = (selectedImage.height / selectedImage.width) * baseW;
    const x = (arOverlay.width - baseW) / 2 + dx;
    const y = (arOverlay.height - baseH) / 2 + dy;
    arCtx.save();
    arCtx.globalAlpha = op;
    arCtx.drawImage(selectedImage, x, y, baseW, baseH);
    arCtx.restore();
    arCtx.strokeStyle = "#3d64d8";
    arCtx.setLineDash([6, 4]);
    arCtx.strokeRect(x, y, baseW, baseH);
    arCtx.setLineDash([]);
  }
  arRafId = requestAnimationFrame(runArLoop);
}

function stopArPreview() {
  if (!arStream) return;
  const tracks = arStream.getTracks();
  tracks.forEach((t) => t.stop());
  arStream = null;
  if (arRafId) {
    cancelAnimationFrame(arRafId);
    arRafId = null;
  }
  arCtx.clearRect(0, 0, arOverlay.width, arOverlay.height);
  startArBtn.disabled = false;
  stopArBtn.disabled = true;
  statusText.textContent = "AR 미리보기를 중지했습니다.";
}

drawPlaceholder();
updateEdgeSensitivityLabel();
