import { useEffect, useRef, useState, useCallback } from "react";
import ChatPanel from "../components/ChatPanel";

// ─── Colour palette ────────────────────────────────────────────────────────────
const PALETTE = [
  // Blacks / greys / whites
  "#000000","#1a1a1a","#333333","#555555","#777777","#999999","#bbbbbb","#dddddd","#eeeeee","#ffffff",
  // Warm reds
  "#4a0000","#7f0000","#b30000","#e60000","#ff3333","#ff6666","#ff9999","#ffcccc",
  // Oranges
  "#7f3300","#cc5200","#ff6600","#ff8533","#ff9f66","#ffb899","#ffd1b3","#ffe8d6",
  // Yellows
  "#665200","#998000","#ccaa00","#ffe033","#ffec66","#fff099","#fff5cc","#fffae6",
  // Greens
  "#003300","#006600","#009900","#00cc00","#33ff33","#66ff66","#99ff99","#ccffcc",
  // Teals
  "#003333","#006666","#009999","#00cccc","#00ffff","#66ffff","#99ffff","#ccffff",
  // Blues
  "#000066","#0000cc","#0033ff","#3366ff","#6699ff","#99bbff","#cce0ff","#e6f0ff",
  // Purples
  "#330033","#660066","#990099","#cc00cc","#ff00ff","#ff66ff","#ffaaff","#ffe0ff",
  // Pinks / reds
  "#660033","#990044","#cc0066","#ff0088","#ff44aa","#ff88cc","#ffbbdd","#ffddee",
  // Browns / skin tones
  "#2a0a00","#4d1f00","#7a3300","#a34500","#c96a2a","#d4845a","#e8aa88","#f5ccaa",
  // Special
  "#e8ff47","#ff4d6d","#4dffb4","#7c3aed","#0ea5e9","#f59e0b",
];

// ─── Brush definitions ─────────────────────────────────────────────────────────
const BRUSHES = [
  { id: "pen",       label: "✒ Pen",       desc: "Smooth pressure pen" },
  { id: "pencil",    label: "✏ Pencil",    desc: "Rough textured pencil" },
  { id: "marker",    label: "🖊 Marker",    desc: "Wide flat marker" },
  { id: "brush",     label: "🖌 Brush",     desc: "Soft round brush" },
  { id: "spray",     label: "🫧 Spray",     desc: "Airbrush spray effect" },
  { id: "crayon",    label: "🖍 Crayon",    desc: "Waxy crayon texture" },
  { id: "calligraphy",label: "🪶 Calligraphy",desc: "Angled calligraphy pen" },
  { id: "eraser",    label: "⬜ Eraser",   desc: "Erase to canvas color" },
  { id: "fill",      label: "🪣 Fill",      desc: "Flood fill area" },
  { id: "eyedropper",label: "🩸 Pick",     desc: "Pick color from canvas" },
  { id: "line",      label: "╱ Line",     desc: "Draw straight lines" },
  { id: "rect",      label: "▭ Rect",     desc: "Draw rectangles" },
  { id: "ellipse",   label: "◯ Ellipse",  desc: "Draw ellipses" },
];

const CANVAS_BG_COLORS = [
  { label: "White",      value: "#ffffff" },
  { label: "Cream",      value: "#fdf8f0" },
  { label: "Black",      value: "#000000" },
  { label: "Dark",       value: "#1a1a2e" },
  { label: "Kraft",      value: "#c4a882" },
  { label: "Sky",        value: "#c9e8f5" },
  { label: "Mint",       value: "#d4f5e5" },
  { label: "Slate",      value: "#334155" },
  { label: "Charcoal",   value: "#2d2d2d" },
  { label: "Warm Grey",  value: "#b0a090" },
];

const SIZE_PRESETS = [1,2,4,6,9,13,18,25,35,48,65];

function formatTime(s) {
  if (s >= 3600) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${h}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
  }
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${String(sec).padStart(2,"0")}`;
}

// ─── Flood fill ───────────────────────────────────────────────────────────────
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  return [r,g,b];
}
function floodFill(ctx, startX, startY, fillColor) {
  const canvas = ctx.canvas;
  const w = canvas.width, h = canvas.height;
  const imgData = ctx.getImageData(0,0,w,h);
  const data = imgData.data;
  const [fr,fg,fb] = hexToRgb(fillColor);
  const idx = (startY * w + startX) * 4;
  const [tr,tg,tb,ta] = [data[idx],data[idx+1],data[idx+2],data[idx+3]];
  if (tr===fr && tg===fg && tb===fb && ta===255) return;
  const stack = [[startX,startY]];
  const visited = new Uint8Array(w*h);
  while (stack.length) {
    const [x,y] = stack.pop();
    if (x<0||x>=w||y<0||y>=h) continue;
    const i=(y*w+x)*4;
    if (visited[y*w+x]) continue;
    visited[y*w+x]=1;
    if (Math.abs(data[i]-tr)>30||Math.abs(data[i+1]-tg)>30||Math.abs(data[i+2]-tb)>30) continue;
    data[i]=fr; data[i+1]=fg; data[i+2]=fb; data[i+3]=255;
    stack.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
  }
  ctx.putImageData(imgData,0,0);
}

export default function DrawingPage({ data, onSubmit, myPlayer, roomSettings, chatMessages, onSendMessage }) {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null); // for shape preview
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#000000");
  const [size, setSize] = useState(6);
  const [opacity, setOpacity] = useState(1);
  const [brush, setBrush] = useState("pen");
  const [canvasBg, setCanvasBg] = useState("#ffffff");
  const [submitted, setSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(data.duration);
  const [history, setHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [chatCollapsed, setChatCollapsed] = useState(true);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [customColor, setCustomColor] = useState("#000000");
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [toolbarTab, setToolbarTab] = useState("brush"); // brush | color | canvas
  const [savedToGallery, setSavedToGallery] = useState(false);
  const lastPos = useRef(null);
  const shapeStart = useRef(null);
  const savedImageRef = useRef(null);

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    setTimeLeft(data.duration);
    setSubmitted(false);
    setHistory([]);
    setHistoryIdx(-1);
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(interval); handleSubmit(); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [data.duration]);

  // ── Init canvas ────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = canvasBg;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    pushHistory();
  }, []);

  // ── Canvas BG change ───────────────────────────────────────────────────────
  const applyCanvasBg = useCallback((newBg) => {
    setCanvasBg(newBg);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const imgData = ctx.getImageData(0,0,canvas.width,canvas.height);
    const tmp = document.createElement("canvas");
    tmp.width = canvas.width; tmp.height = canvas.height;
    const tmpCtx = tmp.getContext("2d");
    tmpCtx.fillStyle = newBg;
    tmpCtx.fillRect(0,0,tmp.width,tmp.height);
    tmpCtx.putImageData(imgData,0,0);
    ctx.drawImage(tmp,0,0);
  }, []);

  // ── History ────────────────────────────────────────────────────────────────
  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    const snapshot = canvas.toDataURL();
    setHistory((h) => {
      const trimmed = h.slice(0, historyIdx + 1);
      const next = [...trimmed, snapshot].slice(-30);
      setHistoryIdx(next.length - 1);
      return next;
    });
  }, [historyIdx]);

  const undo = useCallback(() => {
    if (historyIdx <= 0) return;
    const newIdx = historyIdx - 1;
    const img = new Image();
    img.src = history[newIdx];
    img.onload = () => {
      const ctx = canvasRef.current.getContext("2d");
      ctx.clearRect(0,0,canvasRef.current.width,canvasRef.current.height);
      ctx.drawImage(img,0,0);
    };
    setHistoryIdx(newIdx);
  }, [historyIdx, history]);

  const redo = useCallback(() => {
    if (historyIdx >= history.length - 1) return;
    const newIdx = historyIdx + 1;
    const img = new Image();
    img.src = history[newIdx];
    img.onload = () => {
      const ctx = canvasRef.current.getContext("2d");
      ctx.clearRect(0,0,canvasRef.current.width,canvasRef.current.height);
      ctx.drawImage(img,0,0);
    };
    setHistoryIdx(newIdx);
  }, [historyIdx, history]);

  // Keyboard undo/redo
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z") { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.shiftKey && e.key === "z"))) { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo]);

  // ── Coordinates ───────────────────────────────────────────────────────────
  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - rect.left) * scaleX, y: (src.clientY - rect.top) * scaleY };
  };

  // ── Brush stroke applier ──────────────────────────────────────────────────
  const applyBrush = (ctx, from, to, brushType, col, sz, opa) => {
    const rgba = (hex, a) => {
      const [r,g,b] = hexToRgb(hex);
      return `rgba(${r},${g},${b},${a})`;
    };
    ctx.save();
    ctx.globalAlpha = opa;

    switch (brushType) {
      case "pen":
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = col;
        ctx.lineWidth = sz;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        break;

      case "pencil": {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = rgba(col, 0.6);
        ctx.lineWidth = sz * 0.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(from.x + Math.random()*1.5, from.y + Math.random()*1.5);
        ctx.lineTo(to.x + Math.random()*1.5, to.y + Math.random()*1.5);
        ctx.stroke();
        // secondary lighter line
        ctx.strokeStyle = rgba(col, 0.25);
        ctx.lineWidth = sz * 0.3;
        ctx.beginPath();
        ctx.moveTo(from.x + sz*0.4 + Math.random(), from.y + Math.random());
        ctx.lineTo(to.x + sz*0.4 + Math.random(), to.y + Math.random());
        ctx.stroke();
        break;
      }

      case "marker":
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = Math.min(opa, 0.6);
        ctx.strokeStyle = col;
        ctx.lineWidth = sz * 2.5;
        ctx.lineCap = "square";
        ctx.lineJoin = "bevel";
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        break;

      case "brush":
        ctx.globalCompositeOperation = "source-over";
        const grad = ctx.createRadialGradient(to.x,to.y,0,to.x,to.y,sz);
        grad.addColorStop(0, rgba(col, opa));
        grad.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(to.x, to.y, sz, 0, Math.PI * 2);
        ctx.fill();
        // also draw line for smooth strokes
        ctx.strokeStyle = rgba(col, opa * 0.5);
        ctx.lineWidth = sz * 1.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        break;

      case "spray": {
        const density = Math.floor(sz * 2);
        ctx.fillStyle = col;
        for (let i = 0; i < density; i++) {
          const angle = Math.random() * Math.PI * 2;
          const radius = Math.random() * sz * 1.8;
          const sx = to.x + radius * Math.cos(angle);
          const sy = to.y + radius * Math.sin(angle);
          ctx.globalAlpha = opa * Math.random() * 0.4;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.random() * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case "crayon": {
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = rgba(col, 0.25);
          ctx.lineWidth = sz * (0.5 + Math.random() * 0.8);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(from.x + (Math.random()-0.5)*sz*0.5, from.y + (Math.random()-0.5)*sz*0.5);
          ctx.lineTo(to.x + (Math.random()-0.5)*sz*0.5, to.y + (Math.random()-0.5)*sz*0.5);
          ctx.stroke();
        }
        break;
      }

      case "calligraphy": {
        ctx.strokeStyle = col;
        ctx.lineWidth = sz;
        ctx.lineCap = "butt";
        const angle = Math.PI / 4;
        ctx.setTransform(1, Math.sin(angle), -Math.sin(angle)*0.5, 1, 0, 0);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        ctx.setTransform(1,0,0,1,0,0);
        break;
      }

      case "eraser": {
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "rgba(0,0,0,1)";
        ctx.lineWidth = sz * 2.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        // Redraw bg color underneath
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = canvasBg;
        ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
        break;
      }

      default:
        break;
    }
    ctx.restore();
  };

  // ── Pointer events ─────────────────────────────────────────────────────────
  const startDraw = useCallback((e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const pos = getPos(e, canvas);
    const ctx = canvas.getContext("2d");

    if (brush === "fill") {
      floodFill(ctx, Math.round(pos.x), Math.round(pos.y), color);
      pushHistory();
      return;
    }
    if (brush === "eyedropper") {
      const px = ctx.getImageData(Math.round(pos.x), Math.round(pos.y), 1, 1).data;
      const hex = "#" + [px[0],px[1],px[2]].map((v) => v.toString(16).padStart(2,"0")).join("");
      setColor(hex);
      setBrush("pen");
      return;
    }

    setIsDrawing(true);
    lastPos.current = pos;
    shapeStart.current = pos;

    if (["line","rect","ellipse"].includes(brush)) {
      savedImageRef.current = canvas.toDataURL();
    } else {
      // dot on click
      applyBrush(ctx, pos, pos, brush, color, size, opacity);
    }
  }, [brush, color, size, opacity, canvasBg, pushHistory]);

  const doDraw = useCallback((e) => {
    e.preventDefault();
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const pos = getPos(e, canvas);

    if (["line","rect","ellipse"].includes(brush)) {
      // Restore saved state then draw preview
      const img = new Image();
      img.src = savedImageRef.current;
      img.onload = () => {
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.globalAlpha = opacity;
        ctx.lineCap = "round";
        if (brush === "line") {
          ctx.beginPath();
          ctx.moveTo(shapeStart.current.x, shapeStart.current.y);
          ctx.lineTo(pos.x, pos.y);
          ctx.stroke();
        } else if (brush === "rect") {
          ctx.strokeRect(shapeStart.current.x, shapeStart.current.y,
            pos.x - shapeStart.current.x, pos.y - shapeStart.current.y);
        } else if (brush === "ellipse") {
          const cx = (shapeStart.current.x + pos.x) / 2;
          const cy = (shapeStart.current.y + pos.y) / 2;
          const rx = Math.abs(pos.x - shapeStart.current.x) / 2;
          const ry = Math.abs(pos.y - shapeStart.current.y) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      };
    } else {
      applyBrush(ctx, lastPos.current, pos, brush, color, size, opacity);
      lastPos.current = pos;
    }
  }, [isDrawing, brush, color, size, opacity, canvasBg]);

  const stopDraw = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);
    pushHistory();
  }, [isDrawing, pushHistory]);

  // ── Clear / Submit / Save ──────────────────────────────────────────────────
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = canvasBg;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    pushHistory();
  };

  const handleSubmit = useCallback(() => {
    if (submitted) return;
    setSubmitted(true);
    onSubmit(canvasRef.current.toDataURL("image/png"));
  }, [submitted, onSubmit]);

  const saveToGallery = () => {
    const link = document.createElement("a");
    link.download = `drawvote-${data.prompt?.replace(/\s+/g,"_").slice(0,30) || "drawing"}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
    setSavedToGallery(true);
    setTimeout(() => setSavedToGallery(false), 2000);
  };

  // ── Timer visuals ──────────────────────────────────────────────────────────
  const timerPct = (timeLeft / data.duration) * 100;
  const timerColor = timeLeft > data.duration * 0.4 ? "var(--accent3)" : timeLeft > data.duration * 0.15 ? "var(--accent)" : "var(--accent2)";
  const isShapeTool = ["line","rect","ellipse"].includes(brush);

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }}>
      <div className="mx-auto max-w-7xl px-3 py-4 space-y-3">

        {/* Top bar */}
        <div className="card p-4 anim-fade-up">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="label">Round {data.round}/{data.maxRounds}</span>
                {data.gameMode === "blitz" && (
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                    style={{ background: "rgba(232,255,71,0.15)", color: "var(--accent)" }}>⚡ BLITZ</span>
                )}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl mt-0.5 leading-tight truncate"
                style={{ color: "var(--paper)" }}>
                {data.prompt || data.currentPrompt}
              </h2>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right">
                <p className="label">Time</p>
                <p className="font-mono font-bold text-2xl" style={{ color: timerColor }}>
                  {formatTime(timeLeft)}
                </p>
              </div>
              {!submitted && (
                <button onClick={handleSubmit} className="btn-primary" style={{ padding: "0.6rem 1.2rem" }}>
                  Submit ↑
                </button>
              )}
            </div>
          </div>
          <div className="mt-3 h-1 rounded-full overflow-hidden" style={{ background: "var(--surface)" }}>
            <div className="h-full rounded-full transition-all duration-1000"
              style={{ width: `${timerPct}%`, background: timerColor }} />
          </div>
        </div>

        {/* Main layout */}
        <div className="grid gap-3 lg:grid-cols-[1fr_260px]">

          {/* Canvas area */}
          <div className="space-y-3">
            {/* Toolbar */}
            {!submitted && (
              <div className="card overflow-hidden anim-fade-up stagger-1">
                {/* Tab bar */}
                <div className="flex border-b" style={{ borderColor: "var(--border)" }}>
                  {[
                    { id: "brush", label: "🖌 Brushes" },
                    { id: "color", label: "🎨 Colours" },
                    { id: "canvas", label: "🖼 Canvas" },
                    { id: "actions", label: "⚡ Actions" },
                  ].map((tab) => (
                    <button key={tab.id} onClick={() => setToolbarTab(tab.id)}
                      className="flex-1 py-2.5 text-xs font-bold transition-all"
                      style={{
                        background: toolbarTab === tab.id ? "var(--surface)" : "transparent",
                        color: toolbarTab === tab.id ? "var(--accent)" : "var(--muted)",
                        borderBottom: toolbarTab === tab.id ? "2px solid var(--accent)" : "2px solid transparent",
                      }}>
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Brush tab */}
                {toolbarTab === "brush" && (
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 gap-1.5">
                      {BRUSHES.map((b) => (
                        <button key={b.id} onClick={() => setBrush(b.id)}
                          title={b.desc}
                          className="p-2 rounded-lg text-xs font-semibold text-center transition-all"
                          style={{
                            background: brush === b.id ? "rgba(232,255,71,0.15)" : "var(--surface)",
                            border: `1.5px solid ${brush === b.id ? "var(--accent)" : "var(--border)"}`,
                            color: brush === b.id ? "var(--accent)" : "var(--muted)",
                          }}>
                          {b.label}
                        </button>
                      ))}
                    </div>
                    {/* Size & opacity */}
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="label mb-2">
                          Size — <span style={{ color: "var(--accent)" }}>{size}px</span>
                        </p>
                        <input type="range" min="1" max="65" value={size}
                          onChange={(e) => setSize(Number(e.target.value))}
                          className="w-full" style={{ accentColor: "var(--accent)" }} />
                        <div className="flex gap-1 mt-2 flex-wrap">
                          {SIZE_PRESETS.map((s) => (
                            <button key={s} onClick={() => setSize(s)}
                              className="rounded-full transition-all"
                              style={{
                                width: Math.max(16, Math.min(36, s * 0.7 + 10)),
                                height: Math.max(16, Math.min(36, s * 0.7 + 10)),
                                background: size === s ? "var(--accent)" : "var(--surface)",
                                border: `1px solid ${size === s ? "var(--accent)" : "var(--border)"}`,
                              }} />
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="label mb-2">
                          Opacity — <span style={{ color: "var(--accent)" }}>{Math.round(opacity * 100)}%</span>
                        </p>
                        <input type="range" min="5" max="100" value={Math.round(opacity * 100)}
                          onChange={(e) => setOpacity(Number(e.target.value) / 100)}
                          className="w-full" style={{ accentColor: "var(--accent)" }} />
                        <div className="mt-2 h-6 rounded-lg overflow-hidden border" style={{ borderColor: "var(--border)" }}
                          title="Opacity preview">
                          <div className="h-full w-full" style={{
                            background: `linear-gradient(to right, transparent, ${color})`,
                          }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Colour tab */}
                {toolbarTab === "color" && (
                  <div className="p-4 space-y-4">
                    {/* Current color */}
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl border-2 shrink-0"
                        style={{ background: color, borderColor: "var(--border-bright)" }} />
                      <div className="flex-1">
                        <p className="label mb-1">Current Colour</p>
                        <div className="flex gap-2 items-center">
                          <input type="color" value={customColor}
                            onChange={(e) => { setCustomColor(e.target.value); setColor(e.target.value); }}
                            className="w-10 h-8 rounded cursor-pointer border-0 bg-transparent" />
                          <input value={color} onChange={(e) => setColor(e.target.value)}
                            className="input-base flex-1 font-mono"
                            style={{ padding: "0.35rem 0.6rem", fontSize: "0.8rem" }} />
                        </div>
                      </div>
                    </div>
                    {/* Palette */}
                    <div>
                      <p className="label mb-2">Palette</p>
                      <div className="flex flex-wrap gap-1.5">
                        {PALETTE.map((c) => (
                          <button key={c} onClick={() => setColor(c)} title={c}
                            className="rounded-md transition-all duration-100"
                            style={{
                              width: 22, height: 22, background: c,
                              border: color === c ? "2.5px solid var(--accent)" : "1px solid rgba(255,255,255,0.15)",
                              transform: color === c ? "scale(1.2)" : "scale(1)",
                            }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Canvas tab */}
                {toolbarTab === "canvas" && (
                  <div className="p-4 space-y-4">
                    <div>
                      <p className="label mb-2">Canvas Background</p>
                      <div className="flex flex-wrap gap-2">
                        {CANVAS_BG_COLORS.map((bg) => (
                          <button key={bg.value} onClick={() => applyCanvasBg(bg.value)}
                            title={bg.label}
                            className="flex flex-col items-center gap-1">
                            <div className="w-10 h-10 rounded-xl border-2 transition-all"
                              style={{
                                background: bg.value,
                                borderColor: canvasBg === bg.value ? "var(--accent)" : "var(--border-bright)",
                                transform: canvasBg === bg.value ? "scale(1.1)" : "scale(1)",
                              }} />
                            <span className="text-xs" style={{ color: "var(--muted)", fontSize: "0.65rem" }}>{bg.label}</span>
                          </button>
                        ))}
                        {/* Custom bg */}
                        <div className="flex flex-col items-center gap-1">
                          <label className="w-10 h-10 rounded-xl border-2 overflow-hidden cursor-pointer"
                            style={{ borderColor: "var(--border-bright)" }}>
                            <input type="color" value={canvasBg}
                              onChange={(e) => applyCanvasBg(e.target.value)}
                              className="w-full h-full opacity-0 cursor-pointer" />
                            <div className="w-full h-full -mt-full flex items-center justify-center text-lg pointer-events-none"
                              style={{ background: canvasBg, marginTop: "-100%" }}>🎨</div>
                          </label>
                          <span className="text-xs" style={{ color: "var(--muted)", fontSize: "0.65rem" }}>Custom</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions tab */}
                {toolbarTab === "actions" && (
                  <div className="p-4">
                    <div className="flex flex-wrap gap-2">
                      <button onClick={undo} disabled={historyIdx <= 0} className="btn-ghost"
                        style={{ opacity: historyIdx <= 0 ? 0.4 : 1 }}>
                        ↩ Undo
                      </button>
                      <button onClick={redo} disabled={historyIdx >= history.length - 1} className="btn-ghost"
                        style={{ opacity: historyIdx >= history.length - 1 ? 0.4 : 1 }}>
                        ↪ Redo
                      </button>
                      <button onClick={clearCanvas} className="btn-ghost">🗑 Clear</button>
                      <button onClick={saveToGallery} className="btn-ghost" style={{ color: savedToGallery ? "var(--accent3)" : undefined }}>
                        {savedToGallery ? "✓ Saved!" : "💾 Save to Gallery"}
                      </button>
                      <button onClick={handleSubmit} className="btn-primary">Submit Drawing ↑</button>
                    </div>
                    <p className="text-xs mt-3" style={{ color: "var(--muted)" }}>
                      Tip: <kbd className="px-1 py-0.5 rounded text-xs" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>Ctrl+Z</kbd> undo &nbsp;
                      <kbd className="px-1 py-0.5 rounded text-xs" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>Ctrl+Y</kbd> redo
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Canvas */}
            <div className="card overflow-hidden relative anim-fade-up stagger-2" style={{ padding: 0 }}>
              <canvas
                ref={canvasRef}
                width={1200}
                height={720}
                className={`w-full block ${brush === "eraser" ? "cursor-eraser" : "cursor-pen"}`}
                style={{ touchAction: "none", display: "block", maxHeight: "65vh", objectFit: "contain" }}
                onMouseDown={startDraw}
                onMouseMove={doDraw}
                onMouseUp={stopDraw}
                onMouseLeave={stopDraw}
                onTouchStart={startDraw}
                onTouchMove={doDraw}
                onTouchEnd={stopDraw}
              />
              {submitted && (
                <div className="absolute inset-0 flex items-center justify-center"
                  style={{ background: "rgba(8,11,18,0.85)", backdropFilter: "blur(4px)" }}>
                  <div className="text-center anim-pop">
                    <div className="text-6xl mb-3">🎉</div>
                    <p className="font-display text-3xl" style={{ color: "var(--accent)" }}>Submitted!</p>
                    <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>Waiting for voting phase...</p>
                    <button onClick={saveToGallery} className="btn-ghost mt-4 text-sm" style={{ padding: "0.45rem 1rem" }}>
                      💾 Save to Gallery
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right sidebar */}
          <div className="space-y-3">
            {/* Quick color + brush summary */}
            {!submitted && (
              <div className="card p-4 anim-fade-up stagger-1">
                <p className="label mb-3">Active Tool</p>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl border-2 shrink-0"
                    style={{ background: color, borderColor: "var(--border-bright)" }} />
                  <div>
                    <p className="text-sm font-bold" style={{ color: "var(--paper)" }}>
                      {BRUSHES.find((b) => b.id === brush)?.label || brush}
                    </p>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {size}px · {Math.round(opacity * 100)}%
                    </p>
                  </div>
                </div>
                {/* Quick colors */}
                <p className="label mb-2">Quick Colours</p>
                <div className="flex flex-wrap gap-1.5">
                  {PALETTE.slice(0, 20).map((c) => (
                    <button key={c} onClick={() => setColor(c)}
                      className="rounded-md transition-all"
                      style={{
                        width: 20, height: 20, background: c,
                        border: color === c ? "2px solid var(--accent)" : "1px solid rgba(255,255,255,0.15)",
                      }} />
                  ))}
                </div>
              </div>
            )}

            {/* Room info */}
            <div className="card p-4 anim-fade-up stagger-2">
              <p className="label mb-3">Round Info</p>
              <div className="space-y-2">
                {[
                  { label: "Round", value: `${data.round} / ${data.maxRounds}` },
                  { label: "Mode", value: data.gameMode === "blitz" ? "⚡ Blitz" : "🏆 Champ" },
                  { label: "Time", value: formatTime(timeLeft) },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between py-2 px-3 rounded-lg"
                    style={{ background: "var(--surface)" }}>
                    <span className="text-xs" style={{ color: "var(--muted)" }}>{item.label}</span>
                    <span className="text-xs font-bold" style={{ color: "var(--paper)" }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <ChatPanel messages={chatMessages} onSendMessage={onSendMessage}
              currentUser={myPlayer?.name} collapsed={chatCollapsed}
              onToggle={() => setChatCollapsed((v) => !v)} />
          </div>
        </div>
      </div>
    </div>
  );
}
