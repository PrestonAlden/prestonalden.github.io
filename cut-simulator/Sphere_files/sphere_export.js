// --------------------
// On screen sizes (CSS pixels)
// --------------------

var SPHERE_CSS_SIZE_PX = 420;
var SLIDER_BAR_CSS_PX = 760;

var VIEWER_FIXED_WIDTH_PX = 900;
var PANEL_FIXED_WIDTH_PX = 520;
var VIEWER_MIN_WIDTH_PX = 320;
var VIEWER_MARGIN_PX = 12;
var VIEWER_USE_CLAMP = true;

var DPR = (window.devicePixelRatio || 1);

// Drawing sizes in CSS pixels
var COLHEIGHT_CSS = 98;
var BARHEIGHT_CSS = 14;
var TEXTHEIGHT_CSS = 12;
var ICON_CSS = 35;
var ADD_CUT_AREA_CSS = 72;

var PAD_CSS = 4;
var SLIDER_LEFT_PAD_CSS = 22;
var ICON_LEFT_PAD_CSS = 10;

// Row layout
var ROW_INPUT_Y_CSS = 24;
var ROW_BAR_Y_CSS = 62;
var ANGLE_LABEL_DY_CSS = 16;

// Percent label placement
var PCT_GAP_CSS = 8;
var PCT_WIDTH_CSS = 46;

// Internal sizes
var colheight = Math.round(COLHEIGHT_CSS * DPR);
var barheight = Math.round(BARHEIGHT_CSS * DPR);
var textheight = Math.round(TEXTHEIGHT_CSS * DPR);
var ICON_SIZE = Math.round(ICON_CSS * DPR);
var ADD_CUT_AREA = Math.round(ADD_CUT_AREA_CSS * DPR);

var PAD = Math.round(PAD_CSS * DPR);
var SLIDER_LEFT_PAD = Math.round(SLIDER_LEFT_PAD_CSS * DPR);
var ICON_LEFT_PAD = Math.round(ICON_LEFT_PAD_CSS * DPR);

var ROW_INPUT_Y = Math.round(ROW_INPUT_Y_CSS * DPR);
var ROW_BAR_Y = Math.round(ROW_BAR_Y_CSS * DPR);
var ANGLE_LABEL_DY = Math.round(ANGLE_LABEL_DY_CSS * DPR);

var PCT_GAP = Math.round(PCT_GAP_CSS * DPR);
var PCT_WIDTH = Math.round(PCT_WIDTH_CSS * DPR);

// Slider and sphere sizes
var barlength = Math.round(SLIDER_BAR_CSS_PX * DPR);
var sphereSize = Math.round(SPHERE_CSS_SIZE_PX * DPR);

// Right gutter
var RIGHT_PAD = ICON_LEFT_PAD;
var RIGHT_GUTTER = SLIDER_LEFT_PAD + ICON_LEFT_PAD + ICON_SIZE + RIGHT_PAD;

// Canvas dimensions
var canvasW = barlength + RIGHT_GUTTER;
var canvasH = sphereSize + ADD_CUT_AREA;

// Sphere geometry
var sphereOffsetX = canvasW / 2;
var sphereOffsetY = sphereSize / 2;
var radius = sphereSize * 0.45;

// Appearance
var backgroundColour = "#000";
var barColor = "#8c8cb4";
var cutLineThickness = 2;

// Dynamic rows
var numDiv = 1;
var numCol = 1;

// Display mapping
var DISPLAY_MAX = 1000;
var displayInvert = true;
var DISPLAY_DECIMALS_SHOW = 3;
var DISPLAY_DECIMALS_ACCEPT = 7;

// --------------------
// Images
// --------------------

var buttonImages = [];

var numImagesLoaded = 0;
function imageLoaded() {
  numImagesLoaded++;
  if (numImagesLoaded == buttonImages.length + 1) {
    controlChange = true;
    paintSliders();
  }
}

function createImageUrl(url) {
  var img = new Image();
  img.onload = imageLoaded;
  img.src = url;
  return img;
}

function createStarIcon(filled) {
  var fill = filled ? "#ffd54a" : "none";
  var stroke = "#ffd54a";
  var strokeWidth = filled ? 0 : 2;

  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="35" height="35" viewBox="0 0 35 35">' +
    '<rect width="35" height="35" fill="#000"/>' +
    '<polygon points="17.5,3 21.7,13 32.5,13 23.7,19.2 27.2,29.5 17.5,23.3 7.8,29.5 11.3,19.2 2.5,13 13.3,13"' +
    ' fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + strokeWidth + '"/>' +
    '</svg>';

  var url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  return createImageUrl(url);
}

function getIconIndex(symIndex, isActive) {
  return 2 * symIndex + (isActive ? 1 : 0);
}

// --------------------
// Helpers for dynamic rows
// --------------------

var baseColorNames = ["Red", "Green", "Blue", "Yellow"];
var defaultRowCutColors = ["#ff4a4a", "#44dd66", "#4a7dff", "#ffd84a"];
var rowCutColors = [defaultRowCutColors[0]];

function getDefaultRowCutColor(row) {
  return defaultRowCutColors[row % defaultRowCutColors.length];
}

function ensureRowColorArrayLength() {
  while (rowCutColors.length < getRowCount()) {
    rowCutColors.push(getDefaultRowCutColor(rowCutColors.length));
  }
  if (rowCutColors.length > getRowCount()) {
    rowCutColors.length = getRowCount();
  }
}

function hexToRgb(hex) {
  if (!hex) return [255, 255, 255];
  var normalized = ("" + hex).trim();
  if (normalized.charAt(0) === "#") normalized = normalized.slice(1);
  if (normalized.length === 3) {
    normalized = normalized.charAt(0) + normalized.charAt(0) +
      normalized.charAt(1) + normalized.charAt(1) +
      normalized.charAt(2) + normalized.charAt(2);
  }
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return [255, 255, 255];
  return [
    parseInt(normalized.substring(0, 2), 16),
    parseInt(normalized.substring(2, 4), 16),
    parseInt(normalized.substring(4, 6), 16)
  ];
}

function rgbToHex(r, g, b) {
  function part(v) {
    var s = clampInt(v, 0, 255).toString(16);
    return s.length < 2 ? "0" + s : s;
  }
  return "#" + part(r) + part(g) + part(b);
}

function buildStrokePaletteFromHex(hex) {
  var rgb = hexToRgb(hex);
  var palette = [];
  for (var i = 0; i < 20; i++) {
    var shade = 0.28 + 0.72 * (i / 19);
    palette.push(rgbToHex(
      Math.round(rgb[0] * shade),
      Math.round(rgb[1] * shade),
      Math.round(rgb[2] * shade)
    ));
  }
  return palette;
}

function getRowStrokePalette(row) {
  ensureRowColorArrayLength();
  return buildStrokePaletteFromHex(rowCutColors[row]);
}

function getScaledCutLineWidth() {
  return Math.max(1, cutLineThickness * DPR);
}

function getRowCount() {
  return sym.length;
}

function getRowPaletteIndex(row) {
  return row % fgColor.length;
}

function getRowPalette(row) {
  return fgColor[getRowPaletteIndex(row)];
}

function getRowName(row) {
  return "Cut " + (row + 1);
}

function getRowLongName(row) {
  return "Cut " + (row + 1) + " (" + baseColorNames[getRowPaletteIndex(row)] + ")";
}

function updateCanvasDimensions() {
  numCol = getRowCount();
  canvasH = sphereSize + colheight * numCol + ADD_CUT_AREA;
  canvas.width = canvasW;
  canvas.height = canvasH;
  context = canvas.getContext("2d");
}

function resetRows(count, activeFirst) {
  sym = [];
  div = [];
  customCuts = [];
  rowCutColors = [];

  for (var r = 0; r < count; r++) {
    sym.push(0);
    div.push((activeFirst && r === 0) ? Math.round(barlength / 3) : barlength);
    customCuts.push([]);
    rowCutColors.push(getDefaultRowCutColor(r));
  }

  updateCanvasDimensions();
}

function ensureRowCapacity(count) {
  while (getRowCount() < count) {
    var nextIndex = getRowCount();
    sym.push(0);
    div.push(barlength);
    customCuts.push([]);
    rowCutColors.push(getDefaultRowCutColor(nextIndex));
  }
  updateCanvasDimensions();
}

function addMainCutRow() {
  var nextIndex = getRowCount();
  sym.push(0);
  div.push(Math.round(barlength / 3));
  customCuts.push([]);
  rowCutColors.push(getDefaultRowCutColor(nextIndex));

  updateCanvasDimensions();
  ballImage = null;
  controlChange = true;

  applyFixedViewerWidth();
  updateCustomCutsPanel();
  paintAll();
  updateUrl();
}

function rowIsWithinSliderArea(row) {
  return row >= 0 && row < getRowCount();
}

// --------------------
// Canvas init
// --------------------

var canvas = document.getElementById("screen");
canvas.width = canvasW;
canvas.height = canvasH;

var context = canvas.getContext("2d");
var currentLink = document.getElementById("currentlink");

function setCanvasCssSize(cssW) {
  var aspect = canvas.height / canvas.width;
  canvas.style.width = cssW + "px";
  canvas.style.height = Math.round(cssW * aspect) + "px";
}

function applyPanelWidths() {
  var wrap = document.getElementById("screendiv");
  if (!wrap) return;

  var wrapW = wrap.getBoundingClientRect().width || PANEL_FIXED_WIDTH_PX;
  var panelW = Math.min(PANEL_FIXED_WIDTH_PX, Math.floor(wrapW));

  if (optionsPanel) {
    optionsPanel.style.width = panelW + "px";
    optionsPanel.style.maxWidth = "100%";
    optionsPanel.style.marginLeft = "auto";
    optionsPanel.style.marginRight = "auto";
  }

  if (customCutsPanel) {
    customCutsPanel.style.width = panelW + "px";
    customCutsPanel.style.maxWidth = "100%";
    customCutsPanel.style.marginLeft = "auto";
    customCutsPanel.style.marginRight = "auto";
  }
}

function ensureUiContainer() {
  if (uiContainer) return;

  uiContainer = document.createElement("div");
  uiContainer.id = "uiContainer";
  uiContainer.style.boxSizing = "border-box";
  uiContainer.style.width = "100%";

  var host = document.getElementById("screendiv");
  var row = document.getElementById("viewerRow");

  if (host) {
    if (row && row.nextSibling) host.insertBefore(uiContainer, row.nextSibling);
    else host.appendChild(uiContainer);
  }

  optionsPanel = document.createElement("div");
  optionsPanel.id = "optionsPanel";
  optionsPanel.style.background = backgroundColour;
  optionsPanel.style.color = "#fafafa";
  optionsPanel.style.fontFamily = "serif";
  optionsPanel.style.fontSize = "12px";
  optionsPanel.style.padding = "8px 10px";
  optionsPanel.style.boxSizing = "border-box";
  optionsPanel.style.width = "100%";
  optionsPanel.style.marginTop = "6px";

  uiContainer.appendChild(optionsPanel);

  renderOptionsPanel();
  applyPanelWidths();
}

function applyFixedViewerWidth() {
  var wrap = document.getElementById("screendiv");
  if (!wrap || !canvas) return;

  if (!wrap.style.position || wrap.style.position === "") {
    wrap.style.position = "relative";
  }

  var w = VIEWER_FIXED_WIDTH_PX;

  if (VIEWER_USE_CLAMP) {
    var vw = document.documentElement.clientWidth;
    var maxAllowed = vw - VIEWER_MARGIN_PX * 2;
    if (maxAllowed < VIEWER_MIN_WIDTH_PX) maxAllowed = VIEWER_MIN_WIDTH_PX;
    w = Math.min(w, maxAllowed);
    w = Math.max(w, VIEWER_MIN_WIDTH_PX);
  }

  wrap.style.width = w + "px";

  var designedCssW = Math.round(canvas.width / DPR);

  var side = document.getElementById("viewerSide");
  var sideW = side ? Math.ceil(side.getBoundingClientRect().width) : 0;
  var gap = 10;

  var availableForCanvas = w;
  if (availableForCanvas < 260) availableForCanvas = 260;

  var actualCssW = Math.min(designedCssW, availableForCanvas);
  setCanvasCssSize(actualCssW);

  ensureUiContainer();
  applyPanelWidths();

  ensureViewerOverlay(true);
  syncViewerOverlayPositions();
  attachViewerResizeObserver();
}

function attachViewerResizeObserver() {
  if (window.__viewerResizeObserverAttached) return;
  if (typeof ResizeObserver === "undefined") return;

  var target = document.getElementById("screendiv");
  if (!target) return;

  var observer = new ResizeObserver(function() {
    if (window.updateViewerUiPositions) {
      window.updateViewerUiPositions();
    }
  });

  observer.observe(target);
  if (canvas) observer.observe(canvas);
  window.__viewerResizeObserverAttached = true;
}

window.addEventListener("resize", function () {
  applyFixedViewerWidth();
  paintAll();
});

// --------------------
// Global mouse drag capture
// --------------------

var mouseGlobalDrag = false;

function windowMouseMove(e) {
  handleTouch("mouse", e.clientX, e.clientY, 2);
  if (e.preventDefault) e.preventDefault();
}

function windowMouseUp(e) {
  handleTouch("mouse", e.clientX, e.clientY, 1);
  stopMouseGlobalDrag();
  if (e.preventDefault) e.preventDefault();
}

function startMouseGlobalDrag() {
  if (mouseGlobalDrag) return;
  mouseGlobalDrag = true;

  window.addEventListener("mousemove", windowMouseMove, true);
  window.addEventListener("mouseup", windowMouseUp, true);
  window.addEventListener("blur", windowMouseUp, true);
}

function stopMouseGlobalDrag() {
  if (!mouseGlobalDrag) return;
  mouseGlobalDrag = false;

  window.removeEventListener("mousemove", windowMouseMove, true);
  window.removeEventListener("mouseup", windowMouseUp, true);
  window.removeEventListener("blur", windowMouseUp, true);
}

// --------------------
// Input handling
// --------------------

canvas.addEventListener("mousedown", function (me) { handleMouseEvent(me, 0); }, false);
canvas.addEventListener("mouseup", function (me) { handleMouseEvent(me, 1); }, false);
canvas.addEventListener("mousemove", function (me) { handleMouseEvent(me, 2); }, false);
canvas.addEventListener("mouseleave", function (me) {
  if (mouseGlobalDrag) return;
  handleMouseEvent(me, 3);
}, false);

canvas.addEventListener("contextmenu", function (e) {
  if (e.preventDefault) e.preventDefault();
  return false;
}, false);

canvas.addEventListener("touchstart", function (te) { handleTouchEvent(te, 0); }, false);
canvas.addEventListener("touchend", function (te) { handleTouchEvent(te, 1); }, false);
canvas.addEventListener("touchmove", function (te) { handleTouchEvent(te, 2); }, false);
canvas.addEventListener("touchcancel", function (te) { handleTouchEvent(te, 3); }, false);

function handleMouseEvent(me, type) {
  if (me.preventDefault) me.preventDefault();
  if (me.stopPropagation) me.stopPropagation();

  if (type === 0 && me.button !== 0) return;

  handleTouch("mouse", me.clientX, me.clientY, type);

  if (type === 0 && me.button === 0) {
    if ((mark >= 0 && markId === "mouse") || (dragId === "mouse")) {
      startMouseGlobalDrag();
    }
  }

  if (type === 1) {
    stopMouseGlobalDrag();
  }
}

function handleTouchEvent(te, type) {
  if (te.preventDefault) te.preventDefault();
  if (te.stopPropagation) te.stopPropagation();
  var touches = te.changedTouches;
  for (var i = 0; i < touches.length; i++) {
    var t = touches[i];
    handleTouch(t.identifier, t.clientX, t.clientY, type);
  }
}

function handleTouch(id, clientX, clientY, type) {
  var rect = canvas.getBoundingClientRect();

  var scaleX = canvas.width / rect.width;
  var scaleY = canvas.height / rect.height;

  var x = (clientX - rect.left) * scaleX;
  var y = (clientY - rect.top) * scaleY;

  if (type === 3 || !Number.isFinite(x)) highlights.leave();
  if (type === 2 && id === "mouse" && dragId === null && mark < 0) highlights.move(x, y);
  if (type === 0) highlights.leave();
  if (type === 1 || type === 3) highlights.up(id, x, y, type === 3 || !Number.isFinite(x));
  if (type == 0) handleDown(id, x, y);
  else if (type == 1) handleUp(id, x, y);
  else if (type == 2) handleMove(id, x, y);
  else if (type == 3) handleUp(id, x, y);
}

// --------------------
// Custom cut UI model
// --------------------

var customCuts = [[]];

// --------------------
// North South indicator UI
// --------------------

var nsEnabled = false;
var nsDiamPx = Math.round(12 * DPR);

// --------------------
// Center Points indicator UI
// --------------------

var cpEnabled = false;
var cpDiamPx = Math.round(8 * DPR);
var cpColor = "#000000";

var SPHERE_UI_SETTINGS_KEY = "sphereUiSettings";

function saveUiSettings() {
  try {
    localStorage.setItem(SPHERE_UI_SETTINGS_KEY, JSON.stringify({
      cutLineThickness: cutLineThickness,
      nsEnabled: nsEnabled,
      nsDiamPx: nsDiamPx,
      cpEnabled: cpEnabled,
      cpDiamPx: cpDiamPx,
      cpColor: cpColor
    }));
  } catch (e) {
    console.log("Could not save Sphere UI settings:", e);
  }
}

function loadUiSettings() {
  try {
    var saved = localStorage.getItem(SPHERE_UI_SETTINGS_KEY);
    if (!saved) return;

    var parsed = JSON.parse(saved);

    if (typeof parsed.cutLineThickness === "number" && isFinite(parsed.cutLineThickness)) {
      cutLineThickness = clampFloat(parsed.cutLineThickness, 1, 12);
    }

    if (typeof parsed.nsEnabled === "boolean") {
      nsEnabled = parsed.nsEnabled;
    }

    if (typeof parsed.nsDiamPx === "number" && isFinite(parsed.nsDiamPx)) {
      nsDiamPx = clampInt(Math.round(parsed.nsDiamPx), 2, Math.floor(radius * 1.2));
    }

    if (typeof parsed.cpEnabled === "boolean") {
      cpEnabled = parsed.cpEnabled;
    }

    if (typeof parsed.cpDiamPx === "number" && isFinite(parsed.cpDiamPx)) {
      cpDiamPx = clampInt(Math.round(parsed.cpDiamPx), 2, Math.floor(radius * 1.2));
    }

    if (typeof parsed.cpColor === "string" && /^#[0-9a-fA-F]{6}$/.test(parsed.cpColor)) {
      cpColor = parsed.cpColor;
    }
  } catch (e) {
    console.log("Could not load Sphere UI settings:", e);
  }
}

var uiContainer = null;
var optionsPanel = null;
var customCutsPanel = null;

loadUiSettings();

function renderOptionsPanel() {
  if (!optionsPanel) return;

  var html = "";
  html += "<div style='display:flex; align-items:center; gap:8px; flex-wrap:wrap;'>";
  html += "  <label style='display:flex; align-items:center; gap:8px; cursor:pointer;'>";
  html += "    <input id='nsEnabledBox' type='checkbox' " + (nsEnabled ? "checked" : "") + " />";
  html += "    <span>Enable North South Indictors</span>";
  html += "  </label>";
  html += "</div>";

  html += "<div id='nsSliderWrap' style='margin-top:8px; display:" + (nsEnabled ? "block" : "none") + ";'>";
  html += "  <div style='opacity:0.9; margin-bottom:4px;'>Marker diameter</div>";
  html += "  <input id='nsDiamSlider' type='range' min='2' max='" + Math.floor(radius * 1.2) + "' step='1' value='" + nsDiamPx + "' style='width:100%;' />";
  html += "</div>";

  html += "<div style='display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:12px;'>";
  html += "  <label style='display:flex; align-items:center; gap:8px; cursor:pointer;'>";
  html += "    <input id='cpEnabledBox' type='checkbox' " + (cpEnabled ? "checked" : "") + " />";
  html += "    <span>Show Center Points</span>";
  html += "  </label>";
  html += "</div>";

  html += "<div id='cpSliderWrap' style='margin-top:8px; display:" + (cpEnabled ? "block" : "none") + ";'>";
  html += "  <div style='opacity:0.9; margin-bottom:4px;'>Marker diameter</div>";
  html += "  <input id='cpDiamSlider' type='range' min='2' max='" + Math.floor(radius * 1.2) + "' step='1' value='" + cpDiamPx + "' style='width:100%;' />";
  html += "  <div style='margin-top:8px; display:flex; align-items:center; gap:8px;'>";
  html += "    <div style='opacity:0.9;'>Color:</div>";
  html += "    <input id='cpColorPicker' type='color' value='" + cpColor + "' style='cursor:pointer; width:40px; height:28px; border:1px solid #555; border-radius:4px;' />";
  html += "  </div>";
  html += "</div>";

  optionsPanel.innerHTML = html;

  var nsBox = document.getElementById("nsEnabledBox");
  if (nsBox) {
    nsBox.onchange = function () {
      nsEnabled = !!nsBox.checked;
      saveUiSettings();
      renderOptionsPanel();
      paintAll();
    };
  }

  var nsSlider = document.getElementById("nsDiamSlider");
  if (nsSlider) {
    nsSlider.oninput = function () {
      nsDiamPx = parseInt(nsSlider.value, 10);
      if (isNaN(nsDiamPx)) nsDiamPx = Math.round(12 * DPR);
      saveUiSettings();
      paintAll();
    };
  }

  var cpBox = document.getElementById("cpEnabledBox");
  if (cpBox) {
    cpBox.onchange = function () {
      cpEnabled = !!cpBox.checked;
      saveUiSettings();
      renderOptionsPanel();
      paintAll();
    };
  }

  var cpSlider = document.getElementById("cpDiamSlider");
  if (cpSlider) {
    cpSlider.oninput = function () {
      cpDiamPx = parseInt(cpSlider.value, 10);
      if (isNaN(cpDiamPx)) cpDiamPx = Math.round(8 * DPR);
      saveUiSettings();
      paintAll();
    };
  }

  var cpColorPicker = document.getElementById("cpColorPicker");
  if (cpColorPicker) {
    cpColorPicker.oninput = function () {
      cpColor = cpColorPicker.value;
      saveUiSettings();
      paintAll();
    };
  }
}

function lonColatToVec(lonDeg, colatDeg) {
  var lon = lonDeg * Math.PI / 180.0;
  var col = colatDeg * Math.PI / 180.0;
  var s = Math.sin(col);
  var x = s * Math.cos(lon);
  var y = s * Math.sin(lon);
  var z = Math.cos(col);
  return [x, y, z];
}

function orthonormalizeEye() {
  normalize(eye[0]);

  var dp = dotProd(eye[1], eye[0]);
  eye[1][0] -= dp * eye[0][0];
  eye[1][1] -= dp * eye[0][1];
  eye[1][2] -= dp * eye[0][2];
  normalize(eye[1]);

  vecProd(eye[2], eye[0], eye[1]);
  normalize(eye[2]);
}

function isCustomSymIndex(idx) {
  return (idx === 7);
}

function isRowActive(i) {
  if (isCustomSymIndex(sym[i])) {
    return customCuts[i].length > 0 || div[i] < barlength;
  }
  return div[i] < barlength;
}

function ensureCustomCutsPanel() {
  ensureUiContainer();
  if (customCutsPanel) return;

  customCutsPanel = document.createElement("div");
  customCutsPanel.id = "customCutsPanel";
  customCutsPanel.style.background = backgroundColour;
  customCutsPanel.style.color = "#fafafa";
  customCutsPanel.style.fontFamily = "serif";
  customCutsPanel.style.fontSize = "12px";
  customCutsPanel.style.padding = "8px 10px";
  customCutsPanel.style.boxSizing = "border-box";
  customCutsPanel.style.marginTop = "6px";

  uiContainer.appendChild(customCutsPanel);
  applyPanelWidths();
}

function updateCustomCutsPanel() {
  var anyStar = false;
  for (var i = 0; i < getRowCount(); i++) {
    if (isCustomSymIndex(sym[i])) {
      anyStar = true;
      break;
    }
  }

  if (!anyStar) {
    if (customCutsPanel) customCutsPanel.style.display = "none";
    return;
  }

  ensureCustomCutsPanel();
  customCutsPanel.style.display = "block";

  var html = "";
  html += "<div style='margin-bottom:6px; font-size:13px; color:#ffd54a;'>Custom Circular Cuts</div>";

  for (var c = 0; c < getRowCount(); c++) {
    if (!isCustomSymIndex(sym[c])) continue;

    html += "<div style='margin:6px 0 10px 0; padding:6px; border:1px solid #333; border-radius:6px;'>";
    html += "  <div style='display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;'>";
    html += "    <div style='font-weight:bold;'>" + getRowLongName(c) + "</div>";
    html += "    <button type='button' data-row-index='" + c + "' class='addCutBtn' style='background:#222; color:#fafafa; border:1px solid #555; border-radius:5px; padding:2px 8px; cursor:pointer;'>+</button>";
    html += "  </div>";

    var rows = customCuts[c];
    if (rows.length === 0) {
      html += "<div style='opacity:0.85; margin:4px 0 2px 0;'>No cuts. Press + to add one.</div>";
    } else {
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];

        var lonVal = (row.lon !== null && row.lon !== undefined) ? row.lon : "";
        var colVal = (row.colat !== null && row.colat !== undefined) ? row.colat : "";

        var circChecked = !!row.circ;
        var circN = (row.circN !== null && row.circN !== undefined) ? row.circN : 1;
        if (isNaN(parseInt(circN, 10))) circN = 1;

        var mirrorChecked = !!row.mirror;

        html += "<div style='display:flex; gap:8px; margin-bottom:6px; align-items:flex-end; flex-wrap:wrap;'>";
        html += "  <div style='display:flex; flex-direction:column;'>";
        html += "    <label style='opacity:0.9;'>Longitude (deg)</label>";
        html += "    <input data-row-index='" + c + "' data-cut-index='" + r + "' data-field='lon' value='" + lonVal + "' type='number' step='0.0000001' style='width:140px; padding:3px; border-radius:4px; border:1px solid #555; background:#111; color:#fafafa;'/>";
        html += "  </div>";

        html += "  <div style='display:flex; flex-direction:column;'>";
        html += "    <label style='opacity:0.9;'>Colatitude (deg)</label>";
        html += "    <input data-row-index='" + c + "' data-cut-index='" + r + "' data-field='colat' value='" + colVal + "' type='number' step='0.0000001' style='width:140px; padding:3px; border-radius:4px; border:1px solid #555; background:#111; color:#fafafa;'/>";
        html += "  </div>";

        html += "  <div style='flex:1;'></div>";

        html += "  <button type='button' class='delCutBtn' data-row-index='" + c + "' data-cut-index='" + r + "' ";
        html += "    style='background:#2a1414; color:#fafafa; border:1px solid #777; border-radius:5px; padding:2px 10px; cursor:pointer; height:28px;'>";
        html += "    -";
        html += "  </button>";

        html += "</div>";

        html += "<div style='display:flex; align-items:center; gap:8px; margin:2px 0 6px 0; flex-wrap:wrap;'>";
        html += "  <label style='display:flex; align-items:center; gap:8px; cursor:pointer; user-select:none;'>";
        html += "    <input type='checkbox' class='circBox' data-row-index='" + c + "' data-cut-index='" + r + "' " + (circChecked ? "checked" : "") + " />";
        html += "    <span>Circular Pattern</span>";
        html += "  </label>";

        html += "  <div class='circNWrap' style='display:" + (circChecked ? "flex" : "none") + "; align-items:center; gap:6px;'>";
        html += "    <input type='number' class='circNInput' data-row-index='" + c + "' data-cut-index='" + r + "' min='1' step='1' value='" + (parseInt(circN, 10) || 1) + "' style='width:64px; padding:3px; border-radius:4px; border:1px solid #555; background:#111; color:#fafafa;' />";
        html += "  </div>";
        html += "</div>";

        html += "<div style='display:flex; align-items:center; gap:8px; margin:0 0 6px 0; flex-wrap:wrap;'>";
        html += "  <label style='display:flex; align-items:center; gap:8px; cursor:pointer; user-select:none;'>";
        html += "    <input type='checkbox' class='mirrorBox' data-row-index='" + c + "' data-cut-index='" + r + "' " + (mirrorChecked ? "checked" : "") + " />";
        html += "    <span>Mirror Cut(s)</span>";
        html += "  </label>";
        html += "</div>";

        var hideChecked = !!row.hide;
        var hsChecked = !!row.highlightSingle;

        html += "<div style='display:flex; align-items:center; justify-content:space-between; gap:12px; margin:0 0 10px 0; flex-wrap:wrap;'>";
        html += "  <label style='display:flex; align-items:center; gap:8px; cursor:pointer; user-select:none;'>";
        html += "    <input type='checkbox' class='hideBox' data-row-index='" + c + "' data-cut-index='" + r + "' " + (hideChecked ? "checked" : "") + " />";
        html += "    <span>Hide</span>";
        html += "  </label>";

        html += "  <label style='display:flex; align-items:center; gap:8px; cursor:pointer; user-select:none;'>";
        html += "    <input type='checkbox' class='highlightSingleBox' data-row-index='" + c + "' data-cut-index='" + r + "' " + (hsChecked ? "checked" : "") + " />";
        html += "    <span>Highlight Single</span>";
        html += "  </label>";
        html += "</div>";

        html += "<div style='height:1px; background:#222; margin:10px 0;'></div>";
      }
    }

    html += "</div>";
  }

  customCutsPanel.innerHTML = html;

  var delButtons = customCutsPanel.querySelectorAll(".delCutBtn");
  for (var d2 = 0; d2 < delButtons.length; d2++) {
    delButtons[d2].onclick = function () {
      var rowIndex = parseInt(this.getAttribute("data-row-index"), 10);
      var cutIndex = parseInt(this.getAttribute("data-cut-index"), 10);
      if (isNaN(rowIndex) || isNaN(cutIndex)) return;
      if (!customCuts[rowIndex] || cutIndex < 0 || cutIndex >= customCuts[rowIndex].length) return;

      customCuts[rowIndex].splice(cutIndex, 1);

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
      updateCustomCutsPanel();
    };
  }

  var addButtons = customCutsPanel.querySelectorAll(".addCutBtn");
  for (var i2 = 0; i2 < addButtons.length; i2++) {
    addButtons[i2].onclick = function () {
      var rowIndex2 = parseInt(this.getAttribute("data-row-index"), 10);
      if (isNaN(rowIndex2)) return;

      customCuts[rowIndex2].push({ lon: 0, colat: 90, circ: false, circN: 1, mirror: false, hide: false, highlightSingle: false });

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
      updateCustomCutsPanel();
    };
  }

  var numInputs = customCutsPanel.querySelectorAll("input[data-field]");
  for (var j2 = 0; j2 < numInputs.length; j2++) {
    numInputs[j2].oninput = function () {
      var rowIndex3 = parseInt(this.getAttribute("data-row-index"), 10);
      var cutIndex3 = parseInt(this.getAttribute("data-cut-index"), 10);
      var field3 = this.getAttribute("data-field");

      if (isNaN(rowIndex3) || isNaN(cutIndex3) || !field3) return;
      if (!customCuts[rowIndex3] || !customCuts[rowIndex3][cutIndex3]) return;

      var v = parseFloat(this.value);
      if (isNaN(v)) {
        if (field3 === "lon") customCuts[rowIndex3][cutIndex3].lon = null;
        if (field3 === "colat") customCuts[rowIndex3][cutIndex3].colat = null;
      } else {
        if (field3 === "lon") {
          v = v % 360;
          if (v < 0) v += 360;
          customCuts[rowIndex3][cutIndex3].lon = v;
        }
        if (field3 === "colat") {
          if (v < 0) v = 0;
          if (v > 180) v = 180;
          customCuts[rowIndex3][cutIndex3].colat = v;
        }
      }

      controlChange = true;
      ballImage = null;
      paintBall();
      paintSliders();
      updateUrl();
    };
  }

  var circBoxes = customCutsPanel.querySelectorAll(".circBox");
  for (var k2 = 0; k2 < circBoxes.length; k2++) {
    circBoxes[k2].onchange = function () {
      var rowIndex4 = parseInt(this.getAttribute("data-row-index"), 10);
      var cutIndex4 = parseInt(this.getAttribute("data-cut-index"), 10);
      if (isNaN(rowIndex4) || isNaN(cutIndex4)) return;
      if (!customCuts[rowIndex4] || !customCuts[rowIndex4][cutIndex4]) return;

      customCuts[rowIndex4][cutIndex4].circ = !!this.checked;
      if (!customCuts[rowIndex4][cutIndex4].circN || isNaN(parseInt(customCuts[rowIndex4][cutIndex4].circN, 10))) {
        customCuts[rowIndex4][cutIndex4].circN = 1;
      }

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
      updateCustomCutsPanel();
    };
  }

  var circNInputs = customCutsPanel.querySelectorAll(".circNInput");
  for (var m2 = 0; m2 < circNInputs.length; m2++) {
    circNInputs[m2].oninput = function () {
      var rowIndex5 = parseInt(this.getAttribute("data-row-index"), 10);
      var cutIndex5 = parseInt(this.getAttribute("data-cut-index"), 10);
      if (isNaN(rowIndex5) || isNaN(cutIndex5)) return;
      if (!customCuts[rowIndex5] || !customCuts[rowIndex5][cutIndex5]) return;

      var n = parseInt(this.value, 10);
      if (isNaN(n) || n < 1) n = 1;
      if (n > 360) n = 360;
      customCuts[rowIndex5][cutIndex5].circN = n;

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
    };
  }

  var mirrorBoxes = customCutsPanel.querySelectorAll(".mirrorBox");
  for (var n2 = 0; n2 < mirrorBoxes.length; n2++) {
    mirrorBoxes[n2].onchange = function () {
      var rowIndex6 = parseInt(this.getAttribute("data-row-index"), 10);
      var cutIndex6 = parseInt(this.getAttribute("data-cut-index"), 10);
      if (isNaN(rowIndex6) || isNaN(cutIndex6)) return;
      if (!customCuts[rowIndex6] || !customCuts[rowIndex6][cutIndex6]) return;

      customCuts[rowIndex6][cutIndex6].mirror = !!this.checked;

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
    };
  }

  var hideBoxes = customCutsPanel.querySelectorAll(".hideBox");
  for (var q2 = 0; q2 < hideBoxes.length; q2++) {
    hideBoxes[q2].onchange = function () {
      var rowIndex7 = parseInt(this.getAttribute("data-row-index"), 10);
      var cutIndex7 = parseInt(this.getAttribute("data-cut-index"), 10);
      if (isNaN(rowIndex7) || isNaN(cutIndex7)) return;
      if (!customCuts[rowIndex7] || !customCuts[rowIndex7][cutIndex7]) return;

      customCuts[rowIndex7][cutIndex7].hide = !!this.checked;

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
    };
  }

  var hsBoxes = customCutsPanel.querySelectorAll(".highlightSingleBox");
  for (var w2 = 0; w2 < hsBoxes.length; w2++) {
    hsBoxes[w2].onchange = function () {
      var rowIndex8 = parseInt(this.getAttribute("data-row-index"), 10);
      var cutIndex8 = parseInt(this.getAttribute("data-cut-index"), 10);
      if (isNaN(rowIndex8) || isNaN(cutIndex8)) return;
      if (!customCuts[rowIndex8] || !customCuts[rowIndex8][cutIndex8]) return;

      customCuts[rowIndex8][cutIndex8].highlightSingle = !!this.checked;

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
    };
  }
}

// --------------------
// Derived cut expansion
// --------------------

function clampInt(v, lo, hi) {
  v = parseInt(v, 10);
  if (isNaN(v)) v = lo;
  if (v < lo) v = lo;
  if (v > hi) v = hi;
  return v;
}

function clampFloat(v, lo, hi) {
  if (isNaN(v)) return lo;
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v;
}

function roundToDecimals(v, dec) {
  var p = Math.pow(10, dec);
  return Math.round(v * p) / p;
}

function normalizeLon(lon) {
  lon = lon % 360;
  if (lon < 0) lon += 360;
  return lon;
}

function oppositeLonColat(lon, colat) {
  var lon2 = normalizeLon(lon + 180);
  var col2 = 180 - colat;
  if (col2 < 0) col2 = 0;
  if (col2 > 180) col2 = 180;
  return { lon: lon2, colat: col2 };
}

function expandBaseCutToLonColatList(baseCut) {
  if (!baseCut) return [];
  var lon = baseCut.lon;
  var col = baseCut.colat;
  if (lon === null || lon === undefined) return [];
  if (col === null || col === undefined) return [];

  lon = normalizeLon(lon);
  col = Math.max(0, Math.min(180, col));

  var out = [];

  var circEnabled = !!baseCut.circ;
  var n = 1;

  if (circEnabled) {
    n = clampInt(baseCut.circN, 1, 360);
  }

  if (n <= 1) {
    out.push({ lon: lon, colat: col });
  } else {
    var step = 360 / n;
    for (var i = 0; i < n; i++) {
      out.push({ lon: normalizeLon(lon + i * step), colat: col });
    }
  }

  if (!!baseCut.mirror) {
    var baseLen = out.length;
    for (var j = 0; j < baseLen; j++) {
      var opp = oppositeLonColat(out[j].lon, out[j].colat);
      out.push(opp);
    }
  }

  return out;
}

// --------------------
// Geometry and state
// --------------------

var sym = [0];
var phi = (Math.sqrt(5)-1)/2;

var vec = [
  [
    [1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]
  ], [
    [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]
  ], [
    [1, 1, 1], [-1, -1, -1], [-1, 1, 1], [1, -1, -1],
    [1, -1, 1], [-1, 1, -1], [1, 1, -1], [-1, -1, 1]
  ], [
    [0, 1, 1], [0, -1, -1], [0, -1, 1], [0, 1, -1],
    [1, 1, 0], [-1, -1, 0], [-1, 1, 0], [1, -1, 0],
    [1, 0, 1], [-1, 0, -1], [1, 0, -1], [-1, 0, 1]
  ], [
    [0, 1, phi], [0, -1, -phi], [0, -1, phi], [0, 1, -phi],
    [1, phi, 0], [-1, -phi, 0], [-1, phi, 0], [1, -phi, 0],
    [phi, 0, 1], [-phi, 0, -1], [phi, 0, -1], [-phi, 0, 1]
  ], [
    [1, 1, 1], [-1, -1, -1], [-1, 1, 1], [1, -1, -1],
    [1, -1, 1], [-1, 1, -1], [1, 1, -1], [-1, -1, 1],
    [0, 1, phi + 2], [0, -1, -phi - 2], [0, -1, phi + 2], [0, 1, -phi - 2],
    [1, phi + 2, 0], [-1, -phi - 2, 0], [-1, phi + 2, 0], [1, -phi - 2, 0],
    [phi + 2, 0, 1], [-phi - 2, 0, -1], [phi + 2, 0, -1], [-phi - 2, 0, 1]
  ], [
    [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0],
    [1, 1 + phi, phi], [phi, 1, 1 + phi], [1 + phi, phi, 1],
    [1, 1 + phi, -phi], [phi, 1, -1 - phi], [1 + phi, phi, -1],
    [1, -1 - phi, phi], [phi, -1, 1 + phi], [1 + phi, -phi, 1],
    [1, -1 - phi, -phi], [phi, -1, -1 - phi], [1 + phi, -phi, -1],
    [-1, 1 + phi, phi], [-phi, 1, 1 + phi], [-1 - phi, phi, 1],
    [-1, 1 + phi, -phi], [-phi, 1, -1 - phi], [-1 - phi, phi, -1],
    [-1, -1 - phi, phi], [-phi, -1, 1 + phi], [-1 - phi, -phi, 1],
    [-1, -1 - phi, -phi], [-phi, -1, -1 - phi], [-1 - phi, -phi, -1]
  ], [
    [1, 0, 0]
  ]
];

installSolids(vec);
var noball = false;

// One slider per row
var div = [Math.round(barlength / 3)];

var eye = [
  [1, 0.0001, 0.0001],
  [0.0001, 1, 0.0001],
  [0.0001, 0.0001, 1]
];

var fgColor = [[], [], [], []];

// --------------------
// Viewer overlay
// --------------------

var viewerOverlay = null;
var invertBar = null;
var invertValuesBox = null;
var resetCameraBtn = null;
var addMainCutBtn = null;
var cutThicknessWrap = null;
var cutThicknessSlider = null;
var cutThicknessValueLabel = null;
var arrowButtons = [];
var rotationIntervals = {};
var initialEye = null;

var valueInputs = [];
var percentLabels = [];
var angleInputs = [];
var angleTitleLabels = [];
var rowColorInputs = [];
var rowColorLabels = [];
var angleDisplayOverrides = [];

function removeAllById(id) {
  var nodes = document.querySelectorAll("#" + id);
  for (var i = 0; i < nodes.length; i++) {
    if (nodes[i] && nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
  }
}

function stopAllArrowIntervals() {
  for (var key in rotationIntervals) {
    if (rotationIntervals.hasOwnProperty(key)) {
      clearInterval(rotationIntervals[key]);
    }
  }
  rotationIntervals = {};
}

function ensureViewerOverlay(forceRebuild) {
  var wrap = document.getElementById("screendiv");
  if (!wrap) return;

  if (!wrap.style.position || wrap.style.position === "") {
    wrap.style.position = "relative";
  }

  if (forceRebuild) {
    stopAllArrowIntervals();
    removeAllById("viewerOverlay");
    viewerOverlay = null;
    invertBar = null;
    invertValuesBox = null;
    resetCameraBtn = null;
    addMainCutBtn = null;
    cutThicknessWrap = null;
    cutThicknessSlider = null;
    cutThicknessValueLabel = null;
    arrowButtons = [];
    valueInputs = [];
    percentLabels = [];
    angleInputs = [];
    angleTitleLabels = [];
    rowColorInputs = [];
    rowColorLabels = [];
    angleDisplayOverrides = [];
  }

  if (viewerOverlay) return;

  removeAllById("viewerOverlay");

  viewerOverlay = document.createElement("div");
  viewerOverlay.id = "viewerOverlay";
  viewerOverlay.style.position = "absolute";
  viewerOverlay.style.left = "0";
  viewerOverlay.style.top = "0";
  viewerOverlay.style.right = "0";
  viewerOverlay.style.bottom = "0";
  viewerOverlay.style.pointerEvents = "none";
  viewerOverlay.style.zIndex = "10";
  wrap.appendChild(viewerOverlay);

  invertBar = document.createElement("div");
  invertBar.id = "invertBar";
  invertBar.style.position = "absolute";
  invertBar.style.pointerEvents = "auto";
  invertBar.style.display = "flex";
  invertBar.style.alignItems = "center";
  invertBar.style.gap = "6px";
  invertBar.style.background = "rgba(0,0,0,0.65)";
  invertBar.style.color = "#fafafa";
  invertBar.style.fontFamily = "serif";
  invertBar.style.fontSize = "12px";
  invertBar.style.padding = "2px 6px";
  invertBar.style.border = "1px solid #444";
  invertBar.style.borderRadius = "6px";
  invertBar.style.whiteSpace = "nowrap";

  invertValuesBox = document.createElement("input");
  invertValuesBox.type = "checkbox";
  invertValuesBox.id = "invertValuesBox";
  invertValuesBox.checked = !!displayInvert;
  invertValuesBox.onchange = function () {
    displayInvert = !!invertValuesBox.checked;
    syncPercentLabels();
    syncValueInputs(true);
    syncAngleLabels();
    controlChange = true;
    paintSliders();
  };

  var invertLabel = document.createElement("span");
  invertLabel.textContent = "Invert values";

  invertBar.appendChild(invertValuesBox);
  invertBar.appendChild(invertLabel);
  viewerOverlay.appendChild(invertBar);

  resetCameraBtn = document.createElement("button");
  resetCameraBtn.type = "button";
  resetCameraBtn.id = "resetCameraBtn";
  resetCameraBtn.textContent = "Reset Camera";
  resetCameraBtn.style.position = "absolute";
  resetCameraBtn.style.pointerEvents = "auto";
  resetCameraBtn.style.zIndex = "60";
  resetCameraBtn.style.background = "rgba(0,0,0,0.65)";
  resetCameraBtn.style.color = "#fafafa";
  resetCameraBtn.style.border = "1px solid #444";
  resetCameraBtn.style.borderRadius = "6px";
  resetCameraBtn.style.padding = "4px 8px";
  resetCameraBtn.style.fontFamily = "serif";
  resetCameraBtn.style.fontSize = "12px";
  resetCameraBtn.style.cursor = "pointer";
  resetCameraBtn.style.whiteSpace = "nowrap";
  resetCameraBtn.onclick = function () {
    resetCameraToInitial();
  };
  viewerOverlay.appendChild(resetCameraBtn);

  function createArrowButton(text, rotationFunc) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = text;
    btn.style.position = "absolute";
    btn.style.pointerEvents = "auto";
    btn.style.zIndex = "60";
    btn.style.background = "rgba(0,0,0,0.65)";
    btn.style.color = "#fafafa";
    btn.style.border = "1px solid #444";
    btn.style.borderRadius = "6px";
    btn.style.padding = "4px 8px";
    btn.style.fontFamily = "serif";
    btn.style.fontSize = "12px";
    btn.style.cursor = "pointer";
    btn.style.whiteSpace = "nowrap";
    btn.style.width = "30px";
    btn.style.height = "30px";
    btn.style.display = "flex";
    btn.style.alignItems = "center";
    btn.style.justifyContent = "center";

    btn.onmousedown = function() {
      rotationFunc();
      rotationIntervals[text] = setInterval(rotationFunc, 50);
    };

    btn.onmouseup = function() {
      if (rotationIntervals[text]) {
        clearInterval(rotationIntervals[text]);
        delete rotationIntervals[text];
      }
    };

    btn.onmouseleave = function() {
      if (rotationIntervals[text]) {
        clearInterval(rotationIntervals[text]);
        delete rotationIntervals[text];
      }
    };

    viewerOverlay.appendChild(btn);
    arrowButtons.push(btn);
  }

  createArrowButton("↑", function() {
    var f = -0.02;
    eye[1][0] += f * eye[2][0];
    eye[1][1] += f * eye[2][1];
    eye[1][2] += f * eye[2][2];
    orthonormalizeEye();
    paintBall();
    updateUrl();
  });

  createArrowButton("↓", function() {
    var f = 0.02;
    eye[1][0] += f * eye[2][0];
    eye[1][1] += f * eye[2][1];
    eye[1][2] += f * eye[2][2];
    orthonormalizeEye();
    paintBall();
    updateUrl();
  });

  createArrowButton("←", function() {
    var f = -0.02;
    eye[0][0] += f * eye[2][0];
    eye[0][1] += f * eye[2][1];
    eye[0][2] += f * eye[2][2];
    orthonormalizeEye();
    paintBall();
    updateUrl();
  });

  createArrowButton("→", function() {
    var f = 0.02;
    eye[0][0] += f * eye[2][0];
    eye[0][1] += f * eye[2][1];
    eye[0][2] += f * eye[2][2];
    orthonormalizeEye();
    paintBall();
    updateUrl();
  });

  cutThicknessWrap = document.createElement("div");
  cutThicknessWrap.id = "cutThicknessWrap";
  cutThicknessWrap.style.position = "absolute";
  cutThicknessWrap.style.pointerEvents = "auto";
  cutThicknessWrap.style.zIndex = "60";
  cutThicknessWrap.style.display = "flex";
  cutThicknessWrap.style.alignItems = "center";
  cutThicknessWrap.style.gap = "8px";
  cutThicknessWrap.style.background = "rgba(0,0,0,0.75)";
  cutThicknessWrap.style.color = "#fafafa";
  cutThicknessWrap.style.border = "1px solid #555";
  cutThicknessWrap.style.borderRadius = "6px";
  cutThicknessWrap.style.padding = "6px 10px";
  cutThicknessWrap.style.fontFamily = "serif";
  cutThicknessWrap.style.fontSize = "12px";

  var cutThicknessLabel = document.createElement("span");
  cutThicknessLabel.textContent = "Line thickness";

  cutThicknessSlider = document.createElement("input");
  cutThicknessSlider.type = "range";
  cutThicknessSlider.min = "1";
  cutThicknessSlider.max = "12";
  cutThicknessSlider.step = "0.5";
  cutThicknessSlider.value = String(cutLineThickness);
  cutThicknessSlider.style.width = "120px";
  cutThicknessSlider.oninput = function () {
  var nextThickness = parseFloat(cutThicknessSlider.value);
  if (isNaN(nextThickness)) nextThickness = 2;
  cutLineThickness = clampFloat(nextThickness, 1, 12);
  if (cutThicknessValueLabel) {
    cutThicknessValueLabel.textContent = cutLineThickness.toFixed(1).replace(/\.0$/, "") + " px";
  }
  saveUiSettings();
  ballImage = null;
  controlChange = true;
  paintAll();
  updateUrl();
};

  cutThicknessValueLabel = document.createElement("span");
  cutThicknessValueLabel.textContent = cutLineThickness.toFixed(1).replace(/\.0$/, "") + " px";
  cutThicknessValueLabel.style.minWidth = "36px";
  cutThicknessValueLabel.style.textAlign = "right";

  cutThicknessWrap.appendChild(cutThicknessLabel);
  cutThicknessWrap.appendChild(cutThicknessSlider);
  cutThicknessWrap.appendChild(cutThicknessValueLabel);
  viewerOverlay.appendChild(cutThicknessWrap);

  addMainCutBtn = document.createElement("button");
  addMainCutBtn.type = "button";
  addMainCutBtn.id = "addMainCutBtn";
  addMainCutBtn.textContent = "Add Cut";
  addMainCutBtn.style.position = "absolute";
  addMainCutBtn.style.pointerEvents = "auto";
  addMainCutBtn.style.zIndex = "60";
  addMainCutBtn.style.background = "rgba(0,0,0,0.75)";
  addMainCutBtn.style.color = "#fafafa";
  addMainCutBtn.style.border = "1px solid #555";
  addMainCutBtn.style.borderRadius = "6px";
  addMainCutBtn.style.padding = "6px 12px";
  addMainCutBtn.style.fontFamily = "serif";
  addMainCutBtn.style.fontSize = "12px";
  addMainCutBtn.style.cursor = "pointer";
  addMainCutBtn.style.whiteSpace = "nowrap";
  addMainCutBtn.onclick = function() {
    addMainCutRow();
  };
  viewerOverlay.appendChild(addMainCutBtn);

  window.updateViewerButtonPositions = function() {
    syncViewerOverlayPositions();
  };

  window.updateViewerUiPositions = function() {
    syncViewerOverlayPositions();
  };

  buildOverlayUi();
}

function clearOverlayUiNodes(list) {
  for (var i = 0; i < list.length; i++) {
    if (list[i] && list[i].parentNode) list[i].parentNode.removeChild(list[i]);
  }
}

function buildOverlayUi() {
  if (!viewerOverlay) return;

  buildSurfaceControls();
  clearOverlayUiNodes(valueInputs);
  clearOverlayUiNodes(percentLabels);
  clearOverlayUiNodes(angleInputs);
  clearOverlayUiNodes(angleTitleLabels);
  clearOverlayUiNodes(rowColorInputs);
  clearOverlayUiNodes(rowColorLabels);

  valueInputs = [];
  percentLabels = [];
  angleInputs = [];
  angleTitleLabels = [];
  rowColorInputs = [];
  rowColorLabels = [];
  angleDisplayOverrides = [];

  for (var r = 0; r < getRowCount(); r++) {
    var angTitle = document.createElement("div");
    angTitle.dataset.row = "" + r;
    angTitle.textContent = "Cone Angle:";
    angTitle.style.position = "absolute";
    angTitle.style.pointerEvents = "none";
    angTitle.style.width = "82px";
    angTitle.style.height = "18px";
    angTitle.style.lineHeight = "18px";
    angTitle.style.boxSizing = "border-box";
    angTitle.style.textAlign = "right";
    angTitle.style.color = "#fafafa";
    angTitle.style.fontFamily = "serif";
    angTitle.style.fontSize = "12px";
    angTitle.style.opacity = "0.95";
    angleTitleLabels.push(angTitle);
    viewerOverlay.appendChild(angTitle);

    var ang = document.createElement("input");
    ang.type = "text";
    ang.autocomplete = "off";
    ang.spellcheck = false;
    ang.dataset.row = "" + r;
    ang.style.position = "absolute";
    ang.style.pointerEvents = "auto";
    ang.style.width = "74px";
    ang.style.height = "18px";
    ang.style.lineHeight = "16px";
    ang.style.boxSizing = "border-box";
    ang.style.padding = "0 3px";
    ang.style.border = "0";
    ang.style.outline = "none";
    ang.style.boxShadow = "none";
    ang.style.borderRadius = "4px";
    ang.style.background = "rgba(0,0,0,0.55)";
    ang.style.textAlign = "left";
    ang.style.color = "#fafafa";
    ang.style.fontFamily = "serif";
    ang.style.fontSize = "12px";
    ang.style.opacity = "0.95";
    ang.onkeydown = function (ev) {
      if (!ev || ev.key !== "Enter") return;
      if (ev.preventDefault) ev.preventDefault();

      var rr = parseInt(this.dataset.row, 10);
      if (isNaN(rr)) return;

      var raw = (this.value || "").trim();
      if (!/^\d+(\.\d+)?\s*°?$/.test(raw)) {
        syncAngleLabels(true);
        this.blur();
        return;
      }

      var angDeg = parseFloat(raw.replace(/°/g, "").trim());
      if (isNaN(angDeg)) {
        syncAngleLabels(true);
        this.blur();
        return;
      }
      angDeg = clampFloat(angDeg, 0, 90);

      var d = Math.cos(angDeg * Math.PI / 180.0);
      var jInternal = clampInt(Math.round(d * barlength), 0, barlength);

      div[rr] = jInternal;
      setAngleOverrideForRow(rr, jInternal, raw.replace(/°/g, "").trim() + "°");

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
      this.blur();
    };

    ang.onblur = function () {
      syncAngleLabels(true);
    };

    angleInputs.push(ang);
    viewerOverlay.appendChild(ang);

    var pct = document.createElement("div");
    pct.dataset.row = "" + r;
    pct.style.position = "absolute";
    pct.style.pointerEvents = "none";
    pct.style.width = PCT_WIDTH_CSS + "px";
    pct.style.height = "18px";
    pct.style.lineHeight = "18px";
    pct.style.boxSizing = "border-box";
    pct.style.textAlign = "right";
    pct.style.color = "#fafafa";
    pct.style.fontFamily = "serif";
    pct.style.fontSize = "12px";
    pct.style.opacity = "0.95";
    percentLabels.push(pct);
    viewerOverlay.appendChild(pct);

    var inp = document.createElement("input");
    inp.type = "text";
    inp.autocomplete = "off";
    inp.spellcheck = false;
    inp.dataset.row = "" + r;
    inp.style.position = "absolute";
    inp.style.pointerEvents = "auto";
    inp.style.width = "92px";
    inp.style.height = "18px";
    inp.style.boxSizing = "border-box";
    inp.style.padding = "0 6px";
    inp.style.border = "0";
    inp.style.outline = "none";
    inp.style.boxShadow = "none";
    inp.style.borderRadius = "4px";
    inp.style.background = "rgba(0,0,0,0.55)";
    inp.style.color = "#fafafa";
    inp.style.fontFamily = "serif";
    inp.style.fontSize = "12px";
    inp.style.lineHeight = "16px";
    inp.style.textAlign = "right";

    inp.onkeydown = function (ev) {
      if (!ev || ev.key !== "Enter") return;
      if (ev.preventDefault) ev.preventDefault();

      var rr = parseInt(this.dataset.row, 10);
      if (isNaN(rr)) return;

      var raw = (this.value || "").trim();
      if (!/^\d+(\.\d+)?$/.test(raw)) {
        syncValueInputs(true);
        this.blur();
        return;
      }

      var v = parseFloat(raw);
      if (isNaN(v)) {
        syncValueInputs(true);
        this.blur();
        return;
      }

      v = roundToDecimals(v, DISPLAY_DECIMALS_ACCEPT);
      v = clampFloat(v, 0, DISPLAY_MAX);

      var jInternal = displayValueToInternalJ(v, displayInvert);

      div[rr] = jInternal;
      clearAngleOverrideForRow(rr);

      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
      this.blur();
    };

    inp.onblur = function () {
      syncValueInputs(true);
      syncAngleLabels();
    };

    valueInputs.push(inp);
    viewerOverlay.appendChild(inp);

    var colorLabel = document.createElement("div");
    colorLabel.dataset.row = "" + r;
    colorLabel.textContent = "Color";
    colorLabel.style.position = "absolute";
    colorLabel.style.pointerEvents = "none";
    colorLabel.style.color = "#fafafa";
    colorLabel.style.fontFamily = "serif";
    colorLabel.style.fontSize = "12px";
    colorLabel.style.opacity = "0.95";
    rowColorLabels.push(colorLabel);
    viewerOverlay.appendChild(colorLabel);

    var colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.dataset.row = "" + r;
    colorInput.value = rowCutColors[r] || getDefaultRowCutColor(r);
    colorInput.style.position = "absolute";
    colorInput.style.pointerEvents = "auto";
    colorInput.style.width = "28px";
    colorInput.style.height = "22px";
    colorInput.style.padding = "0";
    colorInput.style.border = "1px solid #666";
    colorInput.style.borderRadius = "4px";
    colorInput.style.background = "rgba(0,0,0,0.55)";
    colorInput.style.cursor = "pointer";
    colorInput.oninput = function () {
      var rowIndex = parseInt(this.dataset.row, 10);
      if (isNaN(rowIndex)) return;
      rowCutColors[rowIndex] = this.value;
      controlChange = true;
      ballImage = null;
      paintAll();
      updateUrl();
    };
    rowColorInputs.push(colorInput);
    viewerOverlay.appendChild(colorInput);

    angleDisplayOverrides.push(null);
  }

  syncPercentLabels();
  syncValueInputs(true);
  syncAngleLabels(true);
  syncViewerOverlayPositions();
}

function internalJToDisplayValue(j, invert) {
  if (j >= barlength) return null;
  var v = (j / barlength) * DISPLAY_MAX;
  if (invert) v = DISPLAY_MAX - v;
  v = clampFloat(v, 0, DISPLAY_MAX);
  return v;
}

function displayValueToInternalJ(v, invert) {
  v = clampFloat(v, 0, DISPLAY_MAX);
  var base = invert ? (DISPLAY_MAX - v) : v;
  var j = Math.round((base / DISPLAY_MAX) * barlength);
  j = clampInt(j, 0, barlength);
  return j;
}

function internalJToPercent(j, invert) {
  if (j >= barlength) return null;
  var p = Math.round((j / barlength) * 100);
  p = clampInt(p, 0, 100);
  if (invert) p = 100 - p;
  return p;
}

function internalJToCutAngleDeg(j) {
  if (j >= barlength) return null;
  var d = j / barlength;
  d = clampFloat(d, 0, 1);
  var ang = Math.acos(d) * 180 / Math.PI;
  return ang;
}

function clearAngleOverrideForRow(row) {
  angleDisplayOverrides[row] = null;
}

function setAngleOverrideForRow(row, jInternal, text) {
  angleDisplayOverrides[row] = { text: text, j: jInternal };
}

function syncPercentLabels() {
  if (!percentLabels || percentLabels.length !== getRowCount()) return;

  for (var r = 0; r < getRowCount(); r++) {
    var el = percentLabels[r];
    if (!el) continue;

    var j = div[r];
    if (j >= barlength) {
      el.textContent = "-";
      el.style.opacity = "0.55";
    } else {
      var pct = internalJToPercent(j, displayInvert);
      el.textContent = pct + "%";
      el.style.opacity = "0.95";
    }
  }
}

function syncAngleLabels(overwriteFocused) {
  if (!angleInputs || angleInputs.length !== getRowCount()) return;
  if (!angleTitleLabels || angleTitleLabels.length !== getRowCount()) return;

  if (overwriteFocused === undefined) overwriteFocused = false;
  var active = document.activeElement;

  for (var r = 0; r < getRowCount(); r++) {
    var el = angleInputs[r];
    var title = angleTitleLabels[r];
    if (!el) continue;

    var j = div[r];
    if (j >= barlength) {
      if (el !== active || overwriteFocused) el.value = "";
      el.disabled = true;
      el.style.opacity = "0.45";
      if (title) title.style.display = "none";
      angleDisplayOverrides[r] = null;
    } else {
      var ang = internalJToCutAngleDeg(j);
      var shown = (ang === null) ? "" : (ang.toFixed(5) + "°");
      var ov = angleDisplayOverrides[r];
      if (ov && ov.j === j && ov.text) {
        shown = ov.text;
      } else if (ov && ov.j !== j) {
        angleDisplayOverrides[r] = null;
      }
      if (el !== active || overwriteFocused) el.value = shown;
      el.disabled = false;
      el.style.opacity = "1";
      if (title) title.style.display = "block";
    }
  }
}

function syncValueInputs(overwriteFocused) {
  if (!valueInputs || valueInputs.length !== getRowCount()) return;

  var active = document.activeElement;

  for (var r = 0; r < getRowCount(); r++) {
    var inp = valueInputs[r];
    if (!inp) continue;

    var j = div[r];

    if (j >= barlength) {
      if (inp !== active || overwriteFocused) inp.value = "";
      inp.disabled = true;
      inp.style.opacity = "0.45";
    } else {
      var dv = internalJToDisplayValue(j, displayInvert);
      var shown = (dv === null) ? "" : dv.toFixed(DISPLAY_DECIMALS_SHOW);

      if (inp !== active || overwriteFocused) {
        inp.value = shown;
      }

      inp.disabled = false;
      inp.style.opacity = "1";
    }
  }
}

function syncViewerOverlayPositions() {
  if (!viewerOverlay || !canvas) return;

  var wrap = document.getElementById("screendiv");
  if (!wrap) return;

  var rect = canvas.getBoundingClientRect();
  if (!rect || rect.width <= 0 || rect.height <= 0) return;

  var wrapRect = wrap.getBoundingClientRect();
  var leftCss = rect.left - wrapRect.left;
  var topCss = rect.top - wrapRect.top;

  viewerOverlay.style.left = leftCss + "px";
  viewerOverlay.style.top = topCss + "px";
  viewerOverlay.style.width = rect.width + "px";
  viewerOverlay.style.height = rect.height + "px";
  viewerOverlay.style.right = "auto";
  viewerOverlay.style.bottom = "auto";

  var scaleX = canvas.width / rect.width;
  var scaleY = canvas.height / rect.height;

  syncSurfaceControls(scaleX,scaleY);
  var sliderLeftCss = SLIDER_LEFT_PAD / scaleX;
  var sliderRightCss = (SLIDER_LEFT_PAD + barlength) / scaleX;
  var sliderWidthCss = barlength / scaleX;

  var yInvertCss = (sphereSize / scaleY) + 2;
  invertBar.style.top = yInvertCss + "px";
  invertBar.style.zIndex = "50";

  var invW = invertBar.getBoundingClientRect().width || 120;
  var invLeft = sliderRightCss - invW - 6;
  if (invLeft < sliderLeftCss) invLeft = sliderLeftCss;
  invertBar.style.left = invLeft + "px";
  invertBar.style.right = "auto";

  if (resetCameraBtn) {
    var resetW = resetCameraBtn.getBoundingClientRect().width || 95;
    resetCameraBtn.style.top = "8px";
    resetCameraBtn.style.left = Math.max(0, rect.width - resetW - 6) + "px";
  }

  if (arrowButtons && arrowButtons.length > 0) {
    var arrowStartTop = 50;
    var arrowSpacing = 38;
    for (var a = 0; a < arrowButtons.length; a++) {
      arrowButtons[a].style.top = (arrowStartTop + a * arrowSpacing) + "px";
      arrowButtons[a].style.left = Math.max(0, rect.width - 38) + "px";
    }
  }

  if (cutThicknessWrap) {
    var thickYInternal = sphereSize + getRowCount() * colheight + Math.round(6 * DPR);
    cutThicknessWrap.style.top = (thickYInternal / scaleY) + "px";
    cutThicknessWrap.style.left = sliderLeftCss + "px";
  }

  if (addMainCutBtn) {
    var addW = addMainCutBtn.getBoundingClientRect().width || 88;
    var addYInternal = sphereSize + getRowCount() * colheight + Math.round(38 * DPR);
    addMainCutBtn.style.top = (addYInternal / scaleY) + "px";
    addMainCutBtn.style.left = (sliderLeftCss + (sliderWidthCss - addW) / 2) + "px";
  }

  var inputWcss = 92;
  var pctWcss = PCT_WIDTH_CSS;
  var angleInputWcss = 74;
  var angleTitleWcss = 82;
  var angleGapCss = 0;
  var colorInputWcss = 28;
  var colorInputHcss = 22;
  var colorLabelGapCss = 6;
  var colorBlockGapCss = 10;

  var centerInternal = SLIDER_LEFT_PAD + Math.round(barlength / 2) - Math.round((inputWcss * DPR) / 2);
  var xCss = centerInternal / scaleX;
  var yBaseCss;

  for (var r = 0; r < getRowCount(); r++) {
    yBaseCss = (sphereSize + r * colheight + ROW_INPUT_Y) / scaleY;

    var inp = valueInputs[r];
    var pct = percentLabels[r];
    var ang = angleInputs[r];
    var angTitle = angleTitleLabels[r];
    var colorInput = rowColorInputs[r];
    var colorLabel = rowColorLabels[r];

    if (!inp || !pct || !ang || !angTitle) continue;

    inp.style.left = xCss + "px";
    inp.style.top = yBaseCss + "px";

    var angleInputLeft = xCss + (inputWcss - angleInputWcss);
    var angleTitleLeft = angleInputLeft - angleTitleWcss - angleGapCss;
    if (angleTitleLeft < 0) {
      angleTitleLeft = 0;
      angleInputLeft = angleTitleWcss + angleGapCss;
    }

    angTitle.style.left = angleTitleLeft + "px";
    angTitle.style.top = (yBaseCss - ANGLE_LABEL_DY_CSS) + "px";

    ang.style.left = angleInputLeft + "px";
    ang.style.top = (yBaseCss - ANGLE_LABEL_DY_CSS) + "px";

    var pctLeftCss = xCss - pctWcss - PCT_GAP_CSS;
    if (pctLeftCss < 0) pctLeftCss = 0;

    pct.style.left = pctLeftCss + "px";
    pct.style.top = yBaseCss + "px";

    if (colorInput && colorLabel) {
  var infoRightCss = xCss + inputWcss;
  var colorLabelLeft = infoRightCss + 10;
  var colorInputLeft = colorLabelLeft + 34;
  var colorTop = yBaseCss - ANGLE_LABEL_DY_CSS + 1;

  colorLabel.style.left = colorLabelLeft + "px";
  colorLabel.style.top = colorTop + "px";

  colorInput.style.left = colorInputLeft + "px";
  colorInput.style.top = (colorTop - 2) + "px";
}
  }
}

// --------------------
// Init variables + URL parsing
// --------------------

function initVariables() {
  for (i = 0; i < 8; i++) {
    fgColor[0][i] = getColour(32 * i, 0, 0);
    fgColor[1][i] = getColour(0, 32 * i, 0);
    fgColor[2][i] = getColour(0, 0, 32 * i);
    fgColor[3][i] = getColour(32 * i, 32 * i, 0);
  }
  for (i = 0; i < 12; i++) {
    fgColor[0][i + 8] = getColour(255, 10 * i, 10 * i);
    fgColor[1][i + 8] = getColour(10 * i, 255, 10 * i);
    fgColor[2][i + 8] = getColour(10 * i, 10 * i, 255);
    fgColor[3][i + 8] = getColour(255, 255, 0);
  }

  for (i = 0; i < vec.length; i++) {
    for (j = 0; j < vec[i].length; j++) {
      normalize(vec[i][j]);
    }
  }

  var params = {};
  var urlquery = location.href.split("?");
  if (urlquery.length > 1) {
    var urlterms = urlquery[1].split("&");
    for (var i1 = 0; i1 < urlterms.length; i1++) {
      var urllr = urlterms[i1].split("=");
      params[urllr[0]] = urllr[1];
    }
  }

  var maxGenericIndex = 0;
  for (var key in params) {
    if (!params.hasOwnProperty(key)) continue;
    var m = key.match(/^(cut|sym|cuts)(\d+)$/);
    if (m) {
      var idx = parseInt(m[2], 10);
      if (!isNaN(idx) && idx > maxGenericIndex) maxGenericIndex = idx;
    }
  }

  var hasOldKeys = false;
  for (var c = 0; c < baseColorNames.length; c++) {
    if (
      params[baseColorNames[c]] ||
      params["sym" + baseColorNames[c]] ||
      params["cuts" + baseColorNames[c]]
    ) {
      hasOldKeys = true;
      break;
    }
  }

  var hasAnyRowParams = !!params["rows"] || maxGenericIndex > 0 || hasOldKeys;

  if (!hasAnyRowParams) {
    resetRows(1, true);
  } else {
    var declaredRows = parseInt(params["rows"], 10);
    if (isNaN(declaredRows) || declaredRows < 1) {
      declaredRows = maxGenericIndex;
      if (declaredRows < 1 && hasOldKeys) declaredRows = 4;
      if (declaredRows < 1) declaredRows = 1;
    }

    resetRows(declaredRows, false);

    if (params["sym"]) {
      var allSym = getParamVal(params["sym"], 0) - 1;
      if (allSym < 0) allSym = 0;
      if (allSym > vec.length - 1) allSym = vec.length - 1;
      for (var rr0 = 0; rr0 < getRowCount(); rr0++) sym[rr0] = allSym;
    }

    for (var r = 0; r < getRowCount(); r++) {
      var rowNum = r + 1;

      var symPar = params["sym" + rowNum];
      if (!symPar && r < 4) symPar = params["sym" + baseColorNames[r]];
      if (symPar) {
        var sVal = getParamVal(symPar, 0) - 1;
        if (sVal < 0) sVal = 0;
        if (sVal > vec.length - 1) sVal = vec.length - 1;
        sym[r] = sVal;
      }

      var cutPar = params["cut" + rowNum];
      if (!cutPar && r < 4) cutPar = params[baseColorNames[r]];

      if (cutPar) {
        if (cutPar.indexOf("custom") === 0) {
          sym[r] = 7;

          var parts = cutPar.split(":");
          if (parts.length > 1 && parts[1] !== "none") {
            var cutDepth = parseInt(parts[1], 10);
            if (isNaN(cutDepth) || cutDepth < 0 || cutDepth > barlength) cutDepth = barlength;
            div[r] = cutDepth;
          } else {
            div[r] = barlength;
          }

          var cutsPar = params["cuts" + rowNum];
          if (!cutsPar && r < 4) cutsPar = params["cuts" + baseColorNames[r]];

          if (cutsPar) {
            var items = cutsPar.split(",");
            for (var t = 0; t < items.length; t++) {
              var p = items[t].split(":");
              if (p.length < 2) continue;

              var lon = parseFloat(p[0]);
              var col = parseFloat(p[1]);
              if (isNaN(lon) || isNaN(col)) continue;

              lon = lon % 360;
              if (lon < 0) lon += 360;
              if (col < 0) col = 0;
              if (col > 180) col = 180;

              var ce = 0;
              var cn = 1;
              var mi = 0;
              var hi = 0;
              var hs = 0;

              if (p.length >= 3) ce = parseInt(p[2], 10) ? 1 : 0;
              if (p.length >= 4) cn = parseInt(p[3], 10);
              if (p.length >= 5) mi = parseInt(p[4], 10) ? 1 : 0;
              if (p.length >= 6) hi = parseInt(p[5], 10) ? 1 : 0;
              if (p.length >= 7) hs = parseInt(p[6], 10) ? 1 : 0;

              if (isNaN(cn) || cn < 1) cn = 1;
              if (cn > 360) cn = 360;

              customCuts[r].push({
                lon: lon,
                colat: col,
                circ: !!ce,
                circN: cn,
                mirror: !!mi,
                hide: !!hi,
                highlightSingle: !!hs
              });
            }
          }
        } else if (cutPar === "none") {
          div[r] = barlength;
        } else {
          var cutVal = parseInt(cutPar, 10);
          if (isNaN(cutVal) || cutVal < 0 || cutVal > barlength) cutVal = barlength;
          div[r] = cutVal;
        }
      }
    }
  }

  for (var a = 0; a < 3; a++) normalize(eye[a]);
  var parA = params["angle"];
  if (parA) {
    var ax = getParamVal(parA, 0);
    var ay = getParamVal(parA, 1) - 90;
    var az = getParamVal(parA, 2);
    if (ax < 0 || ax >= 360) ax = 0;
    if (ay < -90 || ay >= 90) ay = 0;
    if (az < 0 || az >= 360) az = 0;

    var s = Math.sin(Math.PI * ax / 180);
    var c2 = Math.cos(Math.PI * ax / 180);
    var m2 = [[c2, 0, s], [0, 1, 0], [-s, 0, c2]];
    eye = matProd(eye, m2);

    s = Math.sin(Math.PI * ay / 180);
    c2 = Math.cos(Math.PI * ay / 180);
    m2 = [[1, 0, 0], [0, c2, s], [0, -s, c2]];
    eye = matProd(eye, m2);

    s = Math.sin(Math.PI * az / 180);
    c2 = Math.cos(Math.PI * az / 180);
    m2 = [[c2, s, 0], [-s, c2, 0], [0, 0, 1]];
    eye = matProd(eye, m2);
  }

  if (params["noball"]) noball = true;

  solidView = params.surface === "polyhedron" && !isCustomSymIndex(sym[0]);
  if (params["linew"]) {
    var parsedLineWidth = parseFloat(params["linew"]);
    if (!isNaN(parsedLineWidth)) {
      cutLineThickness = clampFloat(parsedLineWidth, 1, 12);
    }
  }

  ensureRowColorArrayLength();
  for (var rc = 0; rc < getRowCount(); rc++) {
    var colorParam = params["color" + (rc + 1)];
    if (colorParam && /^#?[0-9a-fA-F]{6}$/.test(colorParam)) {
      if (colorParam.charAt(0) !== "#") colorParam = "#" + colorParam;
      rowCutColors[rc] = colorParam.toLowerCase();
    }
  }

  ensureUiContainer();
  ensureViewerOverlay(true);
  updateCustomCutsPanel();

  syncPercentLabels();
  syncValueInputs(true);
  syncAngleLabels();
  syncViewerOverlayPositions();

  saveInitialCameraIfNeeded();
}

function getParamVal(param, k) {
  var v = 0;
  for (var i = 0; i < param.length; i++) {
    var c = param.charCodeAt(i) - 48;
    if (c >= 0 && c <= 9) {
      if (k == 0) v = v * 10 + c;
    } else {
      if (k == 0) return v;
      k--;
    }
  }
  return k == 0 ? v : -1;
}

function getColour(r, g, b) {
  var s = ((r * 256 + g) * 256 + b).toString(16);
  while (s.length < 6) s = "0" + s;
  return "#" + s;
}

function paintAll() {
  paintBall();
  paintSliders();
}

// --------------------
// 3D surface markers
// --------------------

function screenPixelToSpherePoint(px, py) {
  var dx = (px - sphereOffsetX) / radius;
  var dy = (py - sphereOffsetY) / radius;
  var rr = dx * dx + dy * dy;
  if (rr > 1) return null;

  var dz = Math.sqrt(1 - rr);

  return [
    dx * eye[0][0] + dy * eye[1][0] + dz * eye[2][0],
    dx * eye[0][1] + dy * eye[1][1] + dz * eye[2][1],
    dx * eye[0][2] + dy * eye[1][2] + dz * eye[2][2]
  ];
}

function projectToScreen(v) {
  return [
    sphereOffsetX + Math.floor(dotProd(v, eye[0]) * radius),
    sphereOffsetY + Math.floor(dotProd(v, eye[1]) * radius),
    dotProd(v, eye[2])
  ];
}

function drawSphericalMarker(centerVec, diamPx, baseRGB) {
  if (solidView) return solidMarker(centerVec,diamPx,baseRGB);
  var centerFront = dotProd(centerVec, eye[2]);
  if (centerFront <= 0) return;

  var rpx = Math.max(1, diamPx / 2);
  var sinA = rpx / radius;
  if (sinA > 0.95) sinA = 0.95;
  var alpha = Math.asin(sinA);
  var cosA = Math.cos(alpha);

  var u = [0, 0, 0], v = [0, 0, 0];
  var helper = (Math.abs(centerVec[2]) < 0.9) ? [0, 0, 1] : [0, 1, 0];
  vecProd(u, helper, centerVec);
  normalize(u);
  vecProd(v, centerVec, u);
  normalize(v);

  var minX = 1e9, minY = 1e9;
  var maxX = -1e9, maxY = -1e9;

  var pc = projectToScreen(centerVec);
  minX = Math.min(minX, pc[0]); maxX = Math.max(maxX, pc[0]);
  minY = Math.min(minY, pc[1]); maxY = Math.max(maxY, pc[1]);

  var steps = 24;
  for (var i = 0; i < steps; i++) {
    var t = (i / steps) * Math.PI * 2;
    var ct = Math.cos(t), st = Math.sin(t);

    var bx = centerVec[0] * cosA + (u[0] * ct + v[0] * st) * sinA;
    var by = centerVec[1] * cosA + (u[1] * ct + v[1] * st) * sinA;
    var bz = centerVec[2] * cosA + (u[2] * ct + v[2] * st) * sinA;

    var pp = projectToScreen([bx, by, bz]);
    if (pp[2] <= 0) continue;
    if (pp[0] < minX) minX = pp[0];
    if (pp[0] > maxX) maxX = pp[0];
    if (pp[1] < minY) minY = pp[1];
    if (pp[1] > maxY) maxY = pp[1];
  }

  minX = Math.max(0, Math.floor(minX - 2));
  minY = Math.max(0, Math.floor(minY - 2));
  maxX = Math.min(canvasW - 1, Math.ceil(maxX + 2));
  maxY = Math.min(sphereSize - 1, Math.ceil(maxY + 2));

  var w = maxX - minX + 1;
  var h = maxY - minY + 1;
  if (w <= 0 || h <= 0) return;

  var img = context.getImageData(minX, minY, w, h);
  var data = img.data;

  for (var yy = 0; yy < h; yy++) {
    var py = minY + yy;
    for (var xx = 0; xx < w; xx++) {
      var px = minX + xx;

      var p = screenPixelToSpherePoint(px, py);
      if (!p) continue;

      var dp = dotProd(p, centerVec);
      if (dp < cosA) continue;

      var f = dotProd(p, eye[2]);
      if (f < 0) continue;

      var shade = 0.35 + 0.65 * f;

      var r = Math.floor(baseRGB[0] * shade);
      var g = Math.floor(baseRGB[1] * shade);
      var b = Math.floor(baseRGB[2] * shade);

      var idx = (yy * w + xx) * 4;
      data[idx + 0] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }

  context.putImageData(img, minX, minY);
}

function drawSphericalMarkerFlat(centerVec, diamPx, baseRGB) {
  if (solidView) return solidMarker(centerVec,diamPx,baseRGB);
  var centerFront = dotProd(centerVec, eye[2]);
  if (centerFront <= 0) return;

  var rpx = Math.max(1, diamPx / 2);
  var sinA = rpx / radius;
  if (sinA > 0.95) sinA = 0.95;
  var alpha = Math.asin(sinA);
  var cosA = Math.cos(alpha);

  var u = [0, 0, 0], v = [0, 0, 0];
  var helper = (Math.abs(centerVec[2]) < 0.9) ? [0, 0, 1] : [0, 1, 0];
  vecProd(u, helper, centerVec);
  normalize(u);
  vecProd(v, centerVec, u);
  normalize(v);

  var minX = 1e9, minY = 1e9;
  var maxX = -1e9, maxY = -1e9;

  var pc = projectToScreen(centerVec);
  minX = Math.min(minX, pc[0]); maxX = Math.max(maxX, pc[0]);
  minY = Math.min(minY, pc[1]); maxY = Math.max(maxY, pc[1]);

  var steps = 24;
  for (var i = 0; i < steps; i++) {
    var t = (i / steps) * Math.PI * 2;
    var ct = Math.cos(t), st = Math.sin(t);

    var bx = centerVec[0] * cosA + (u[0] * ct + v[0] * st) * sinA;
    var by = centerVec[1] * cosA + (u[1] * ct + v[1] * st) * sinA;
    var bz = centerVec[2] * cosA + (u[2] * ct + v[2] * st) * sinA;

    var pp = projectToScreen([bx, by, bz]);
    if (pp[2] <= 0) continue;
    if (pp[0] < minX) minX = pp[0];
    if (pp[0] > maxX) maxX = pp[0];
    if (pp[1] < minY) minY = pp[1];
    if (pp[1] > maxY) maxY = pp[1];
  }

  minX = Math.max(0, Math.floor(minX - 2));
  minY = Math.max(0, Math.floor(minY - 2));
  maxX = Math.min(canvasW - 1, Math.ceil(maxX + 2));
  maxY = Math.min(sphereSize - 1, Math.ceil(maxY + 2));

  var w = maxX - minX + 1;
  var h = maxY - minY + 1;
  if (w <= 0 || h <= 0) return;

  var img = context.getImageData(minX, minY, w, h);
  var data = img.data;

  for (var yy = 0; yy < h; yy++) {
    var py = minY + yy;
    for (var xx = 0; xx < w; xx++) {
      var px = minX + xx;

      var p = screenPixelToSpherePoint(px, py);
      if (!p) continue;

      var dp = dotProd(p, centerVec);
      if (dp < cosA) continue;

      var f = dotProd(p, eye[2]);
      if (f < 0) continue;

      var idx = (yy * w + xx) * 4;
      data[idx + 0] = baseRGB[0];
      data[idx + 1] = baseRGB[1];
      data[idx + 2] = baseRGB[2];
      data[idx + 3] = 255;
    }
  }

  context.putImageData(img, minX, minY);
}

function drawNorthSouthIndicators3D() {
  var north = [0, 0, 1];
  var south = [0, 0, -1];

  var maxD = Math.max(Math.round(6 * DPR), Math.floor(radius * 1.2));
  var d = nsDiamPx;
  if (d < Math.round(2 * DPR)) d = Math.round(2 * DPR);
  if (d > maxD) d = maxD;

  drawSphericalMarker(north, d, [0, 0, 0]);
  drawSphericalMarker(south, d, [140, 140, 140]);
}

function drawCenterPoints3D() {
  var maxD = Math.max(Math.round(6 * DPR), Math.floor(radius * 1.2));
  var d = cpDiamPx;
  if (d < Math.round(2 * DPR)) d = Math.round(2 * DPR);
  if (d > maxD) d = maxD;

  var colorHex = cpColor.substring(1);
  var r = parseInt(colorHex.substring(0, 2), 16);
  var g = parseInt(colorHex.substring(2, 4), 16);
  var b = parseInt(colorHex.substring(4, 6), 16);
  var rgbColor = [r, g, b];

  for (var j = 0; j < getRowCount(); j++) {
    if (isCustomSymIndex(sym[j])) {
      for (var t = 0; t < customCuts[j].length; t++) {
        var base = customCuts[j][t];
        if (base && base.hide) continue;

        var expanded = expandBaseCutToLonColatList(base);
        if (!expanded.length) continue;

        for (var e = 0; e < expanded.length; e++) {
          var v = lonColatToVec(expanded[e].lon, expanded[e].colat);
          drawSphericalMarkerFlat(v, d, rgbColor);
        }
      }
    } else {
      var axes = vec[sym[j]];
      if (!axes) continue;

      for (var a = 0; a < axes.length; a++) {
        var vAxis = axes[a];
        drawSphericalMarkerFlat(vAxis, d, rgbColor);
      }
    }
  }
}

// --------------------
// Rendering
// --------------------

var ballImage = null;
var controlChange = true;

function paintBall() {
  highlights.begin();
  context.fillStyle = backgroundColour;
  context.fillRect(0, 0, canvasW, sphereSize);

  if (solidView) {
    paintSolid();
  } else if (!ballImage) {
    if (noball) {
      context.fillStyle = "#fafafa";
      context.beginPath();
      context.arc(sphereOffsetX, sphereOffsetY, radius, 0, Math.PI * 2, true);
      context.fill();
    } else {
      for (var i = 0; i < 150; i++) {
        var f = Math.sqrt(1 - i / 22500.0 * i) * radius;
        context.fillStyle = getColour(i + 100, i + 100, i + 100);
        context.beginPath();
        context.arc(sphereOffsetX, sphereOffsetY, f, 0, Math.PI * 2, true);
        context.fill();
      }
    }

    ballImage = context.getImageData(0, 0, canvasW, sphereSize);
  } else {
    context.putImageData(ballImage, 0, 0);
  }

  if (nsEnabled) {
  drawNorthSouthIndicators3D();
  }

  for (var j = 0; j < getRowCount(); j++) {
    if (div[j] >= barlength && !isCustomSymIndex(sym[j])) continue;

    if (isCustomSymIndex(sym[j])) {
      for (var t = 0; t < customCuts[j].length; t++) {
        var base = customCuts[j][t];
        if (base && base.hide) continue;

        var expanded = expandBaseCutToLonColatList(base);
        if (!expanded.length) continue;

        var highlightBaseOnly = !!(base && base.highlightSingle);

        for (var e = 0; e < expanded.length; e++) {
          var v = lonColatToVec(expanded[e].lon, expanded[e].colat);

          var cl = j;
          if (highlightBaseOnly && e === 0) cl = -1;

          if (div[j] < barlength) {
            var f2 = div[j] / barlength;
            drawCirc(v, f2, cl, highlights.keyFor(j, e, base));
          }
        }
      }
    } else {
      var axes = vec[sym[j]];
      if (!axes) continue;

      for (var a2 = 0; a2 < axes.length; a2++) {
        var vAxis2 = axes[a2];
        if (div[j] < barlength) {
          var f3 = div[j] / barlength;
          drawCirc(vAxis2, f3, j, highlights.keyFor(j, a2));
        }
      }
    }
  }

  highlights.render();
  if (cpEnabled) {
    drawCenterPoints3D();
  }
}

function paintSliders() {
  if (!controlChange) return;
  controlChange = false;

  context.fillStyle = backgroundColour;
  context.fillRect(0, sphereSize, canvasW, canvas.height - sphereSize);

  for (var i = 0; i < getRowCount(); i++) {
    var rowTop = sphereSize + i * colheight;

    context.fillStyle = barColor;
    context.fillRect(
      SLIDER_LEFT_PAD,
      rowTop + ROW_BAR_Y,
      barlength,
      barheight
    );

    context.fillStyle = rowCutColors[i] || getDefaultRowCutColor(i);
    var j = div[i];
    var halfThumb = Math.round(3 * DPR);
    context.fillRect(Math.round(j) + SLIDER_LEFT_PAD - halfThumb, rowTop + ROW_BAR_Y - 2, 2 * halfThumb, barheight + 4);
  }

  syncPercentLabels();
  syncValueInputs(false);
  syncAngleLabels();
  syncViewerOverlayPositions();
}

// Draw circle on ball surface perp to v1, at distance d
function drawCirc(v, d, cl, key) {
  var path = highlights.pathFor(key, cl);
  if (solidView) return solidCut(v,d,cl,path);
  var palette = cl < 0 ? null : getRowStrokePalette(cl);
  var v1 = [];
  var v2 = [];
  vecProd(v1, v, eye[2]);
  normalize(v1);
  vecProd(v2, v1, v);
  var e = Math.sqrt(1 - d * d);
  drawArc(v, v1, v2, d, e, path, palette);
  v2[0] = -v2[0]; v2[1] = -v2[1]; v2[2] = -v2[2];
  drawArc(v, v2, v1, d, e, path, palette);
  v1[0] = -v1[0]; v1[1] = -v1[1]; v1[2] = -v1[2];
  drawArc(v, v1, v2, d, e, path, palette);
  v2[0] = -v2[0]; v2[1] = -v2[1]; v2[2] = -v2[2];
  drawArc(v, v2, v1, d, e, path, palette);
}

function drawArc(v, v1, v2, d, e, path, palette) {
  var ac = 120;
  var j = 0;
  var prevx, prevy;
  var vr = [];

  for (var i = 0; i <= ac; i++) {
    vr[0] = (v2[0] * i + v1[0] * (ac - i)) / ac;
    vr[1] = (v2[1] * i + v1[1] * (ac - i)) / ac;
    vr[2] = (v2[2] * i + v1[2] * (ac - i)) / ac;
    normalize(vr);

    vr[0] = vr[0] * e + v[0] * d;
    vr[1] = vr[1] * e + v[1] * d;
    vr[2] = vr[2] * e + v[2] * d;

    var f = dotProd(vr, eye[2]);
    if (f >= 0) {
      var x = sphereOffsetX + Math.floor(dotProd(vr, eye[0]) * radius);
      var y = sphereOffsetY + Math.floor(dotProd(vr, eye[1]) * radius);
      if (j > 0) {
        context.lineWidth = getScaledCutLineWidth();
        context.lineCap = "round";
        context.lineJoin = "round";
        context.strokeStyle = palette ? palette[Math.floor(f * 19)] : "#555";
        if (j === 1) path.moveTo(prevx, prevy);
        path.lineTo(x, y);
        context.beginPath();
        context.moveTo(prevx, prevy);
        context.lineTo(x, y);
        context.stroke();
      }
      prevx = x;
      prevy = y;
      j++;
    }
  }
}

function normalize(v) {
  var ln = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  v[0] /= ln; v[1] /= ln; v[2] /= ln;
}

function dotProd(v, w) {
  return v[0] * w[0] + v[1] * w[1] + v[2] * w[2];
}

function vecProd(u, v, w) {
  u[0] = v[1] * w[2] - v[2] * w[1];
  u[1] = v[2] * w[0] - v[0] * w[2];
  u[2] = v[0] * w[1] - v[1] * w[0];
}

function matProd(m1, m2) {
  var r = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (var i = 0; i < 3; i++)
    for (var j = 0; j < 3; j++)
      for (var k = 0; k < 3; k++)
        r[i][j] += m1[i][k] * m2[k][j];
  return r;
}

function cloneEyeBasis(src) {
  return [
    [src[0][0], src[0][1], src[0][2]],
    [src[1][0], src[1][1], src[1][2]],
    [src[2][0], src[2][1], src[2][2]]
  ];
}

function saveInitialCameraIfNeeded() {
  if (initialEye) return;
  initialEye = cloneEyeBasis(eye);
}

function resetCameraToInitial() {
  if (!initialEye) return;

  eye = cloneEyeBasis(initialEye);
  orthonormalizeEye();

  dragId = null;

  controlChange = true;
  ballImage = null;
  paintAll();
  updateUrl();
}

// --------------------
// URL updates
// --------------------

function updateUrl() {
  var url = location.href.split(/[?#]/)[0] + "?";
  if (solidView) url += "surface=polyhedron&";
  url += "rows=" + getRowCount() + "&";
  url += "linew=" + cutLineThickness.toFixed(1).replace(/\.0$/, "") + "&";

  for (var i = 0; i < getRowCount(); i++) {
    var rowName = i + 1;
    var cutParam = "none";

    if (isCustomSymIndex(sym[i])) {
      cutParam = "custom:" + (div[i] < barlength ? div[i] : "none");
    } else if (div[i] < barlength) {
      cutParam = "" + div[i];
    }

    url += "cut" + rowName + "=" + cutParam + "&";
    url += "sym" + rowName + "=" + (sym[i] + 1) + "&";
    url += "color" + rowName + "=" + encodeURIComponent((rowCutColors[i] || getDefaultRowCutColor(i)).replace(/^#/, "")) + "&";

    if (customCuts[i] && customCuts[i].length > 0) {
      url += "cuts" + rowName + "=";

      var wroteAny = false;
      for (var t = 0; t < customCuts[i].length; t++) {
        var row = customCuts[i][t];
        var lon = row.lon;
        var col = row.colat;
        if (lon === null || lon === undefined) continue;
        if (col === null || col === undefined) continue;

        if (wroteAny) url += ",";
        wroteAny = true;

        var ce = row.circ ? 1 : 0;
        var cn = clampInt(row.circN, 1, 360);
        var mi = row.mirror ? 1 : 0;
        var hi = row.hide ? 1 : 0;
        var hs = row.highlightSingle ? 1 : 0;

        url += Math.round(lon) + ":" + Math.round(col) + ":" + ce + ":" + cn + ":" + mi + ":" + hi + ":" + hs;
      }

      url += "&";
    }
  }

  if (noball) url += "noball&";

  url += "angle=";
  var eye2 = [[], [], []];
  for (var i2 = 0; i2 < 3; i2++) {
    for (var j2 = 0; j2 < 3; j2++) eye2[i2][j2] = eye[i2][j2];
  }

  var t2 = Math.atan2(-eye2[1][0], eye2[1][1]);
  var az = Math.floor(t2 * 180 / Math.PI);
  if (az < 0) az += 360;
  var s2 = Math.sin(-t2);
  var c2 = Math.cos(-t2);
  var m2 = [[c2, s2, 0], [-s2, c2, 0], [0, 0, 1]];
  eye2 = matProd(eye2, m2);

  t2 = Math.atan2(-eye2[2][1], eye2[2][2]);
  var ay = Math.floor(t2 * 180 / Math.PI) + 90;
  s2 = Math.sin(-t2);
  c2 = Math.cos(-t2);
  m2 = [[1, 0, 0], [0, c2, s2], [0, -s2, c2]];
  eye2 = matProd(eye2, m2);

  t2 = Math.atan2(-eye2[2][0], eye2[2][2]);
  var ax = Math.floor(t2 * 180 / Math.PI);
  if (ax < 0) ax += 360;

  url += ax + "," + ay + "," + az;

  currentLink.href = url;
}

// --------------------
// Interaction
// --------------------

var mark = -1, markId;
var dragId = null;
var lastX, lastY;

function pointInSphere(x, y) {
  var dx = x - sphereOffsetX;
  var dy = y - sphereOffsetY;
  return (dx * dx + dy * dy) <= (radius * radius);
}

function handleDown(id, x, y) {
  if (y > sphereSize && y < sphereSize + getRowCount() * colheight) {
    var k = Math.floor((y - sphereSize) / colheight);
    if (rowIsWithinSliderArea(k)) {
      if (x < SLIDER_LEFT_PAD + barlength + ICON_LEFT_PAD) {
        var d = Math.abs(x - SLIDER_LEFT_PAD - div[k]);
        if (d < Math.round(7 * DPR)) {
          mark = k;
          markId = id;
          div[mark] = x - SLIDER_LEFT_PAD;
          if (div[mark] < 0) div[mark] = 0;
          if (div[mark] > barlength) div[mark] = barlength;
        }
      }
    }
    controlChange = true;
    paintAll();
    updateUrl();
  } else if (y <= sphereSize && dragId === null && pointInSphere(x, y)) {
    highlights.down(id, x, y);
    dragId = id;
    lastX = x;
    lastY = y;
  }
}

function handleUp(id, x, y) {
  if (mark >= 0 && markId == id) {
    mark = -1;
    paintAll();
    updateUrl();
  } else if (dragId == id) {
    dragId = null;
  }
}

function handleMove(id, x, y) {
  if (mark >= 0 && markId == id) {
    var i = x - SLIDER_LEFT_PAD;
    if (i < 0) i = 0;
    if (i > barlength) i = barlength;
    div[mark] = i;
    controlChange = true;
    paintAll();
    updateUrl();
  } else if (dragId == id) {
    if (!highlights.moved(id, x, y)) return;
    var dx = x - lastX;
    var dy = y - lastY;
    lastX = x;
    lastY = y;

    var f = dx / radius;
    eye[0][0] += f * eye[2][0];
    eye[0][1] += f * eye[2][1];
    eye[0][2] += f * eye[2][2];

    f = dy / radius;
    eye[1][0] += f * eye[2][0];
    eye[1][1] += f * eye[2][1];
    eye[1][2] += f * eye[2][2];

    orthonormalizeEye();

    paintBall();
    updateUrl();
  }
}

// --------------------
// Boot
// --------------------

ensureUiContainer();
initVariables();
applyFixedViewerWidth();

updateUrl();
paintBall();
imageLoaded();

// Allow external scripts to force redraw
window.forceRedrawSphere = function () {
  controlChange = true;
  ballImage = null;
  paintAll();
};
