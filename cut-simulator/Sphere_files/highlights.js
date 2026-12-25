// Use only the visible strokes emitted by the two renderers. Identity stays
// tied to a cut, while screen geometry is rebuilt for each camera position.
const highlights = (() => {
  const undo = document.getElementById('undoHighlight');
  const lines = new Map();
  const selected = new Map();
  const customIds = new WeakMap();
  let nextId = 0;
  let hover = null;
  let press = null;
  // Interleave hues so successive clicks are easy to distinguish.
  const colors = [
    '#00d8ff', '#ffb000', '#854dff', '#13cf75', '#ff3b91',
    '#2176ff', '#ff6a22', '#ad35e5', '#98d700', '#ef2360',
    '#00a499', '#ffe033', '#6246ed', '#00ee9d', '#cf106e',
    '#43b4ff', '#db5214', '#ee57fc', '#5cc427', '#ff727d',
    '#0068c8', '#f8ca74', '#9c2bc2', '#00975e', '#f209aa',
    '#59f0ef', '#c78d00', '#ba97ff', '#74ef53', '#b51946',
    '#2886b5', '#ff865c', '#7034b9', '#02cdaf', '#f25bba',
    '#4554ff', '#e6ed38', '#bd4a98', '#008353', '#ff4860',
    '#86ceff', '#ee8400', '#6026f3', '#9af3b5', '#de3673',
    '#0091ff', '#e2ba1d', '#db79ff', '#45ae81', '#ff956f'
  ];

  function keyFor(row, index, base) {
    if (!base) return row + ':' + sym[row] + ':' + index;
    if (!customIds.has(base)) customIds.set(base, ++nextId);
    return 'custom:' + customIds.get(base) + ':' + index;
  }

  function pathFor(key, row) {
    const path = new Path2D();
    lines.set(key, {path, row});
    return path;
  }

  function render() {
    for (const key of selected.keys()) if (!lines.has(key)) selected.delete(key);
    undo.disabled = selected.size === 0;
    if (!selected.size && hover === null) return;
    context.save();
    context.lineJoin = context.lineCap = 'round';
    const pixel = canvas.width / canvas.clientWidth;
    const width = Math.max(getScaledCutLineWidth(), 2.8 * pixel);
    function draw(key, preview) {
      const line = lines.get(key);
      if (!line) return;
      const color = selected.has(key) ? colors[selected.get(key)] :
        (line.row < 0 ? '#555555' : rowCutColors[line.row]);
      const rgb = hexToRgb(color).map(c => Math.round(c + (255 - c) * .48));
      context.lineWidth = width + 1.6 * pixel;
      context.strokeStyle = 'rgba(12,24,40,.62)';
      context.stroke(line.path);
      context.lineWidth = width;
      context.strokeStyle = preview ? rgbToHex(...rgb) : color;
      context.stroke(line.path);
    }
    for (const key of selected.keys()) if (key !== hover) draw(key, false);
    if (hover !== null) draw(hover, true);
    context.restore();
  }

  // Prefer the closest stroke at crossings. Ties favor the last drawn cut.
  function hit(x, y, touch) {
    if (!pointInSphere(x,y)) return null;
    const pixel = canvas.width / canvas.clientWidth;
    let best = (touch ? 10 : 4) * pixel + getScaledCutLineWidth() / 2;
    let found = null;
    context.save();
    context.lineCap = context.lineJoin = 'round';
    for (const [key, {path}] of lines) {
      context.lineWidth = best * 2;
      if (!context.isPointInStroke(path,x,y)) continue;
      found = key;
      let low = 0;
      for (let i=0; i<5; i++) {
        const mid = (best + low) / 2;
        context.lineWidth = mid * 2;
        if (context.isPointInStroke(path,x,y)) best = mid;
        else low = mid;
      }
    }
    context.restore();
    return found;
  }

  function preview(key) {
    if (key === hover) return;
    hover = key;
    canvas.style.cursor = key === null ? '' : 'pointer';
    paintBall();
  }

  function down(id,x,y) {
    const key = hit(x,y,id !== 'mouse');
    press = key === null ? null : {id,x,y,key};
  }

  function moved(id,x,y) {
    if (!press || press.id !== id) return true;
    const tolerance = (id === 'mouse' ? 4 : 9) * canvas.width / canvas.clientWidth;
    if (Math.hypot(x-press.x,y-press.y) <= tolerance) return false;
    press = null;
    return true;
  }

  function up(id,x,y,cancelled) {
    if (!press || press.id !== id) return;
    const key = press.key;
    if (!cancelled && !moved(id,x,y) && hit(x,y,id !== 'mouse') === key) {
      selected.set(key, ((selected.get(key) ?? -1) + 1) % colors.length);
      hover = null;
      paintBall();
    }
    press = null;
  }

  undo.addEventListener('click', () => {
    selected.clear();
    hover = press = null;
    canvas.style.cursor = '';
    paintBall();
  });
  return {keyFor, pathFor, begin: () => lines.clear(), render, down, moved, up,
    move: (x,y) => preview(hit(x,y,false)), leave: () => preview(null)};
})();
