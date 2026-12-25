// Each section shares a timeline. A track's own loop length determines its frame.
const sweepPlayer = (() => {
  const active = new Set(), slots = new Map();
  const waiting = new Set();
  let loading = 0;
  function pump() {
    while (loading < 4 && waiting.size) {
      const next = [...waiting].find(s => s.visible()) || waiting.values().next().value;
      waiting.delete(next);
      loading++;
      next.load().finally(() => { loading--; pump(); });
    }
  }
  let raf = 0;
  function animate() {
    raf = 0;
    const time = performance.now();
    for (const slot of active) slot.draw(time);
    if (active.size) raf = requestAnimationFrame(animate);
  }

  // Browsers block fetch(file:). Only the Desktop preview uses these local
  // copies of the GIF bytes. HTTP previews read the original GIFs directly.
  function bytes(url, signal) {
    if (url.protocol !== "file:") {
      return fetch(url, {signal, credentials:"omit"}).then(response => {
        if (!response.ok) throw Error("GIF response " + response.status);
        return response.arrayBuffer();
      });
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      function cleanup() {
        script.remove();
        signal.removeEventListener("abort", cancel);
      }
      function cancel() { cleanup(); reject(Error("Local preview cancelled")); }
      signal.addEventListener("abort", cancel, {once:true});
      script.onerror = cancel;
      script.addEventListener("gifdata", event => {
        cleanup();
        resolve(event.detail);
      }, {once:true});
      script.src = url.href + ".js";
      document.head.append(script);
    });
  }

  const dialog = document.createElement("dialog");
  dialog.className = "sweep-zoom";
  dialog.setAttribute("aria-label", "Enlarged animation");
  dialog.innerHTML = `
    <div class="zoom-stage"></div>
    <div class="zoom-controls" role="group" aria-label="Animation playback">
      <button type="button" aria-label="Previous frame" aria-keyshortcuts="ArrowLeft ," title="Previous frame (← or comma)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h2v16H5zm14 0L8 12l11 8z"/></svg>
      </button>
      <button type="button" class="zoom-play" title="Pause or play (Space)" autofocus>Pause</button>
      <button type="button" aria-label="Next frame" aria-keyshortcuts="ArrowRight ." title="Next frame (→ or period)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 4h2v16h-2zM5 4l11 8-11 8z"/></svg>
      </button>
      <span class="zoom-count" aria-label="Frame number"></span>
    </div>
    <button class="zoom-close" type="button" aria-label="Close enlarged animation">×</button>`;
  const stage = dialog.querySelector(".zoom-stage");
  const controls = dialog.querySelector(".zoom-controls");
  const [previous, play, next] = controls.querySelectorAll("button");
  const counter = controls.querySelector(".zoom-count");
  let enlarged = null;

  function clearZoom() {
    if (!enlarged) return;
    clearTimeout(enlarged.timer);
    enlarged.abort.abort();
    if (enlarged.reader) enlarged.reader.close();
    enlarged = null;
    stage.replaceChildren();
  }

  function enableZoom(element, open) {
    element.tabIndex = 0;
    element.setAttribute("role", "button");
    element.setAttribute("aria-haspopup", "dialog");
    element.title = "Click to enlarge";
    element.addEventListener("click", open);
    element.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (!event.repeat) open();
      }
    });
  }

  function showFrame(view, image) {
    const target = view.canvas;
    const width = image.displayWidth || image.width;
    const height = image.displayHeight || image.height;
    if (target.width !== width || target.height !== height) {
      target.width = width;
      target.height = height;
    }
    const ctx = target.getContext("2d");
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(image,0,0);
    stage.classList.remove("sweep-loader");
    if (!target.isConnected) stage.replaceChildren(target);
  }

  function display(view, image, index) {
    showFrame(view,image);
    view.count ||= view.preview()?.tracks.selectedTrack?.frameCount;
    view.index = index;
    view.delay = image.duration ? image.duration / 1000 : 30;
    counter.textContent = (index + 1) + " / " + view.count;
  }

  // Follow the table clock until the viewer takes control. A paused viewer
  // owns its position, so a late decode cannot move it past the chosen frame.
  function zoomFrame(element, image, index) {
    const view = enlarged;
    if (!view || view.element !== element || !view.follow) return;
    if (!view.sharp) display(view,image,index);
    if (view.reader && !view.busy) renderZoom(view,index);
  }

  function schedule(view) {
    clearTimeout(view.timer);
    if (view.paused || view.follow || view !== enlarged) return;
    view.timer = setTimeout(() => {
      view.target = (view.index + 1) % view.count;
      renderZoom(view,view.target);
    },view.delay);
  }

  async function renderZoom(view,index) {
    if (view.busy || view !== enlarged) return;
    const reader = view.reader || view.preview();
    if (!reader || reader.state === "closed") return;
    view.busy = true;
    const version = view.version;
    let frame;
    try {
      ({image:frame} = await reader.decode({frameIndex:index}));
      if (view !== enlarged || version !== view.version) return;
      display(view,frame,index);
      view.sharp = reader === view.reader;
      schedule(view);
    } catch {
      if (view === enlarged && reader === view.reader) {
        reader.close();
        view.reader = null;
        view.sharp = false;
        if (!view.preview()) nativeZoom(view.url,view.label);
      }
    } finally {
      if (frame) frame.close();
      view.busy = false;
      if (view === enlarged && !view.follow && version !== view.version) {
        renderZoom(view,view.target);
      }
    }
  }

  function control(delta) {
    const view = enlarged;
    if (!view || view.index < 0 || !view.count) return;
    clearTimeout(view.timer);
    view.version++;
    view.follow = false;
    if (delta) {
      // Accumulate rapid clicks even while a previous seek is decoding.
      const base = view.paused ? view.target : view.index;
      view.target = (base + delta + view.count) % view.count;
      view.paused = true;
      renderZoom(view,view.target);
    } else {
      view.paused = !view.paused;
      if (view.paused) view.target = view.index;
      else if (view.target !== view.index) renderZoom(view,view.target);
      else schedule(view);
    }
    play.textContent = view.paused ? "Play" : "Pause";
  }
  previous.onclick = () => control(-1);
  next.onclick = () => control(1);
  play.onclick = () => control(0);

  function nativeZoom(src, alt) {
    controls.hidden = true;
    const image = new Image();
    image.alt = alt;
    image.onload = image.onerror = () => {
      if (image.parentNode === stage) stage.classList.remove("sweep-loader");
    };
    stage.replaceChildren(image);
    image.src = src;
  }

  async function openZoom(element, src, label, native, preview = () => null, initial = -1) {
    clearZoom();
    const url = new URL(src,document.baseURI);
    if (url.hostname === "thumb.wikimedia.org") {
      url.hostname = "upload.wikimedia.org";
      url.pathname = url.pathname.replace("/thumb/","/").replace(/\/[^/]+$/,"");
    }
    const view = enlarged = {
      element, label, preview, url:url.href, abort:new AbortController(),
      canvas:document.createElement("canvas"), follow:!native, paused:false,
      version:0, index:-1, target:0, delay:30, count:preview()?.tracks.selectedTrack?.frameCount
    };
    stage.classList.add("sweep-loader");
    controls.hidden = false;
    play.textContent = "Pause";
    counter.textContent = "";
    dialog.setAttribute("aria-label",label);
    dialog.showModal();
    if (!window.ImageDecoder) return nativeZoom(url.href,label);
    const current = element.querySelector("canvas");
    if (current && initial >= 0) display(view,current,initial);
    try {
      const data = await bytes(url,view.abort.signal);
      if (view !== enlarged) return;
      const reader = new ImageDecoder({data,type:"image/gif",transfer:[data.buffer || data]});
      await reader.tracks.ready;
      if (view !== enlarged) { reader.close(); return; }
      view.reader = reader;
      view.count = reader.tracks.selectedTrack.frameCount;
      if (!view.follow) renderZoom(view,view.target);
    } catch {
      if (view === enlarged && !preview()) nativeZoom(url.href,label);
    }
  }

  function attach(img, clock, small) {
    const container = document.createElement("span");
    container.className = "sweep-slot" + (small ? " sweep-small" : "");
    enableZoom(container, () => openZoom(container,
      solid ? img.dataset.solidFrames : img.dataset.sphereFrames,
      container.getAttribute("aria-label"), failed, () => decoder, last));
    if (img.id) container.id = img.id;
    img.replaceWith(container);
    const source = img.dataset.sphereSrc, alt = img.alt;
    let solid = false, near = false, visible = false, retained = false;
    let controller, decoder, canvas, pending, count, last = -1;
    let failed = false;

    function stop() {
      waiting.delete(slot);
      active.delete(slot);
      if (controller) controller.abort();
      controller = null;
      if (decoder) decoder.close();
      decoder = null;
      pending = null;
      if (canvas) canvas.width = 0;
      canvas = null;
      last = -1;
      failed = false;
      container.replaceChildren();
      container.classList.remove("sweep-loader");
      container.removeAttribute("aria-busy");
    }

    function fallback() {
      stop();
      failed = true;
      const native = new Image();
      native.alt = container.getAttribute("aria-label");
      native.onerror = () => {
        if (native.parentNode === container) container.textContent = "GIF unavailable";
      };
      container.append(native);
      native.src = solid ? img.dataset.polyhedralSrc : source;
      if (enlarged?.element === container) nativeZoom(native.src,native.alt);
    }

    async function load() {
      const task = controller = new AbortController();
      try {
        if (!window.ImageDecoder) return fallback();
        const url = new URL(solid ? img.dataset.solidFrames : img.dataset.sphereFrames, document.baseURI);
        const data = await bytes(url, task.signal);
        if (task.signal.aborted) return;
        const reader = decoder = new ImageDecoder({data, type:"image/gif", transfer:[data.buffer || data]});
        await reader.tracks.ready;
        if (task.signal.aborted) return;
        count = reader.tracks.selectedTrack.frameCount;
        if (!count) throw Error("Empty GIF");
        canvas = document.createElement("canvas");
        canvas.width = small ? 150 : 263;
        canvas.height = canvas.width;
        reconcile();
      } catch (err) {
        if (!task.signal.aborted) fallback();
      }
    }

    function draw(now) {
      if (clock.start == null) clock.start = now;
      const tick = Math.floor((now-clock.start)/30);
      const index = tick % count;
      if (pending || index === last) return;
      const task = decoder;
      pending = task.decode({frameIndex:index});
      pending.then(({image}) => {
        if (decoder !== task) { image.close(); return; }
        pending = null;
        // A decoder seeking into a long loop can take several ticks to catch up.
        if (!visible || Math.floor((performance.now()-clock.start)/30) - tick > 2) {
          image.close();
          return;
        }
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        zoomFrame(container,image,index);
        image.close();
        last = index;
        if (!canvas.isConnected) {
          container.classList.remove("sweep-loader");
          container.removeAttribute("aria-busy");
          container.replaceChildren(canvas);
        }
      }).catch(() => { if (decoder === task) fallback(); });
    }

    function reconcile() {
      if (document.hidden || (!retained && !near && !visible) || !container.getClientRects().length) {
        if (controller || failed || waiting.has(slot)) stop();
        return;
      }
      if (!controller && !failed && (near || visible)) {
        container.classList.add("sweep-loader");
        container.setAttribute("aria-busy","true");
        waiting.add(slot);
        queueMicrotask(pump);
      } else if (!near && !visible && waiting.delete(slot)) {
        stop();
      }
      if (visible && canvas) {
        active.add(slot);
        if (!raf) raf = requestAnimationFrame(animate);
      } else active.delete(slot);
    }
    const slot = {
      draw, reconcile, load, visible: () => visible,
      setRange(key, value) {
        if (key === 0) visible = value;
        if (key === 1) near = value;
        if (key === 2) retained = value;
        reconcile();
      },
      switchView(next) {
        if (next !== solid) stop();
        solid = next;
        container.setAttribute("aria-label",alt + (solid ? " (polyhedral view)" : ""));
        reconcile();
      }
    };
    slots.set(container,slot);
    return slot;
  }

  function observe() {
    document.body.append(dialog);
    dialog.addEventListener("keydown", event => {
      if (event.key === "Escape") event.stopPropagation();
      if (controls.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
      const back = event.key === "ArrowLeft" || event.key === ",";
      const forward = event.key === "ArrowRight" || event.key === ".";
      if (back || forward || event.key === " ") {
        event.preventDefault();
        if (event.key !== " " || !event.repeat) control(back ? -1 : forward ? 1 : 0);
      }
    });
    dialog.addEventListener("click", event => {
      if (event.target === dialog || event.target.closest(".zoom-close")) dialog.close();
    });
    dialog.addEventListener("close", () => { if (!dialog.open) clearZoom(); });
    const illustration = document.querySelector(".wiki-thumb img[data-illustration]");
    if (illustration) {
      enableZoom(illustration, () => openZoom(illustration,"https://upload.wikimedia.org/wikipedia/commons/f/f4/Conical_sweep_on_a_sphere_with_varying_cone_angle.gif",illustration.alt,true));
      slots.set(illustration, {
        setRange(key, inside) {
          if (key === 1 && inside) illustration.src = illustration.dataset.illustration;
          if (key === 2 && !inside) illustration.removeAttribute("src");
        },
        reconcile() {}
      });
    }
    let observers = [];
    function setup() {
      for (const observer of observers) observer.disconnect();
      observers = [0,1,2].map(key => {
        const observer = new IntersectionObserver(entries => {
          for (const e of entries) slots.get(e.target).setRange(key,e.isIntersecting);
        }, {rootMargin: (key * innerHeight) + "px 0px"});
        for (const element of slots.keys()) observer.observe(element);
        return observer;
      });
    }
    setup();
    let timer;
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(setup,150);
    });
    document.addEventListener("visibilitychange", () => {
      for (const s of slots.values()) s.reconcile();
    });
  }
  return {attach,observe};
})();

document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".cut-depth-table").forEach(function (wrapper) {
    const table = wrapper.querySelector("table");
    if (!table) return;

    const polyhedral = wrapper.querySelector(".polyhedral-toggle");
    const clock = {start:null};
    const tracks = [];
    if (polyhedral) {
      const preview = document.getElementById(polyhedral.dataset.preview);
      if (preview) tracks.push(sweepPlayer.attach(preview,clock,false));
      for (const img of table.querySelectorAll("img[data-polyhedral-src]")) {
        tracks.push(sweepPlayer.attach(img,clock,true));
      }
      function updateView() {
        for (const track of tracks) track.switchView(polyhedral.checked);
      }
      polyhedral.addEventListener("change", updateView);
      updateView();
    }

    const hideIntersections = wrapper.querySelector(".hide-intersections-toggle");
    const hidePhases = wrapper.querySelector(".hide-phases-toggle");
    const scaleMinus = wrapper.querySelector(".table-scale-minus");
    const scalePlus = wrapper.querySelector(".table-scale-plus");
    const scaleValue = wrapper.querySelector(".table-scale-value");

    table.querySelectorAll("tbody tr").forEach(function (row) {
      const cells = row.querySelectorAll("td");
      const phase = cells[1] ? cells[1].textContent.trim() : "";
      const intersection = cells[2] ? cells[2].textContent.trim() : "";

      row.classList.toggle("phase-row", phase !== "" && phase !== "NA");
      row.classList.toggle("intersection-row", intersection !== "" && intersection !== "NA");
    });

    function updateRowFilters() {
      const intersectionsHidden = hideIntersections && hideIntersections.checked;
      const phasesHidden = hidePhases && hidePhases.checked;

      wrapper.classList.toggle("hide-intersections", intersectionsHidden);
      wrapper.classList.toggle("hide-phases", phasesHidden);

      for (const track of tracks) track.reconcile();
      if (hidePhases) {
        hidePhases.disabled = intersectionsHidden;
        hidePhases.closest("label").classList.toggle("is-disabled", intersectionsHidden);
      }

      if (hideIntersections) {
        hideIntersections.disabled = phasesHidden;
        hideIntersections.closest("label").classList.toggle("is-disabled", phasesHidden);
      }
    }

    if (hideIntersections) {
      hideIntersections.addEventListener("change", function () {
        if (hideIntersections.checked && hidePhases) hidePhases.checked = false;
        updateRowFilters();
      });
    }

    if (hidePhases) {
      hidePhases.addEventListener("change", function () {
        if (hidePhases.checked && hideIntersections) hideIntersections.checked = false;
        updateRowFilters();
      });
    }

    let scale = 0.75;
    const minScale = 0.5;
    const maxScale = 1.8;
    const scaleStep = 0.1;

    function setScale(nextScale) {
      scale = Math.min(maxScale, Math.max(minScale, nextScale));
      wrapper.style.setProperty("--table-scale", scale.toFixed(2));
      if (scaleValue) scaleValue.textContent = `${Math.round(scale * 100)}%`;
    }

    if (scaleMinus) {
      scaleMinus.addEventListener("click", function () {
        setScale(scale - scaleStep);
      });
    }

    if (scalePlus) {
      scalePlus.addEventListener("click", function () {
        setScale(scale + scaleStep);
      });
    }

    updateRowFilters();
    setScale(scale);
  });
  sweepPlayer.observe();
});


document.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.matches('.copy-angle')){event.preventDefault();event.target.click();}});
let statusTimer;
document.addEventListener('click',async event=>{
const target=event.target.closest('.copy-angle');if(!target)return;
const text=target.dataset.copy;const status=document.querySelector('.copy-status');
try{await navigator.clipboard.writeText(text);target.classList.add('copied-angle');setTimeout(()=>target.classList.remove('copied-angle'),1200);status.textContent='Angle copied';}
catch{status.textContent='Copy this angle: '+text;}
clearTimeout(statusTimer);statusTimer=setTimeout(()=>status.textContent='',5000);
});
