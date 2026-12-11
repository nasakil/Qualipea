import { GRADES, parseValidGrade } from './theme';
import { evaluateSampleGrading } from './grading';

export const DEFAULT_PI_URL = 'http://10.42.0.1:8000';

export function normalizeUrl(raw) {
  let trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return DEFAULT_PI_URL;
  if (!/^https?:\/\//i.test(trimmed)) trimmed = `http://${trimmed}`;
  // Strip accidental trailing route paths if user pasted e.g. http://10.42.0.1:8000/live
  return trimmed.replace(/\/(live|stream|video|status|health|capture|analyze|grade|predict|scan|result)(\/.*)?$/i, '');
}

export function piLiveUrl(baseUrl, nonce = Date.now()) {
  return `${normalizeUrl(baseUrl)}/live?t=${nonce}`;
}

export function piStreamUrl(baseUrl, nonce = Date.now()) {
  return `${normalizeUrl(baseUrl)}/stream?t=${nonce}`;
}

export function piCaptureImageUrl(baseUrl, captureId) {
  return `${normalizeUrl(baseUrl)}/capture/${encodeURIComponent(captureId)}/image.jpg`;
}

/**
 * Builds a minimal, self-contained HTML page for WebView that displays the Pi 5
 * MJPEG `/stream` full-bleed with `object-fit: contain` and posts real frame-load,
 * error, and stall events back to React Native.
 */
export function buildStreamHtml(streamUrl) {
  const safeUrl = JSON.stringify(String(streamUrl || ''));
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #111613;
  }
  #feed {
    display: block;
    position: absolute;
    top: 50%;
    left: 50%;
    width: 100vh;
    height: 100vw;
    transform: translate(-50%, -50%) rotate(90deg);
    object-fit: contain;
    background: #111613;
  }
</style>
</head>
<body>
<img id="feed" alt="Live RPi camera stream" />
<script>
(function() {
  var img = document.getElementById('feed');
  var connected = false;
  var stopped = false;

  function send(type, detail) {
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, detail: detail || '' }));
      }
    } catch (_) {}
  }

  window.__stopQualiPeaStream = function() {
    stopped = true;
    try {
      img.onload = null;
      img.onerror = null;
      img.removeAttribute('src');
      img.src = '';
    } catch (_) {}
  };

  img.onload = function() {
    if (stopped) return;
    if (!connected) {
      connected = true;
      send('connected', img.naturalWidth + 'x' + img.naturalHeight);
    }
  };

  img.onerror = function() {
    if (stopped) return;
    connected = false;
    send('error', 'stream_load_failed');
  };

  // Start MJPEG stream
  img.src = ${safeUrl};

  // Guard for cached/immediate decode edge cases
  setTimeout(function() {
    if (!stopped && !connected && img.complete && img.naturalWidth > 0) {
      connected = true;
      send('connected', img.naturalWidth + 'x' + img.naturalHeight);
    }
  }, 400);
})();
</script>
</body>
</html>`;
}

function resolvePiUrl(base, rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^(data:|file:)/i.test(trimmed)) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try { const u = new URL(trimmed); return base + u.pathname + u.search; } catch { return null; }
  }
  return `${base}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

function toDataUri(rawBase64) {
  if (!rawBase64 || typeof rawBase64 !== 'string') return null;
  const trimmed = rawBase64.trim();
  if (!trimmed) return null;
  if (/^data:image\//i.test(trimmed)) return trimmed;
  return `data:image/jpeg;base64,${trimmed}`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const externalSignal = options.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function checkPiHealth(baseUrl) {
  const base = normalizeUrl(baseUrl);
  const paths = ['/status', '/health', '/'];
  const start = Date.now();
  for (const p of paths) {
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),4500);
    try {
      const res = await fetch(base+p,{signal:controller.signal});
      if (res.status === 404 || res.status === 405) continue;
      if (!res.ok) return {ok:false,url:base,status:'Server error',error:'HTTP '+res.status};
      const data = await res.json();
      if (!(typeof data?.camera_ready === 'boolean' || typeof data?.model_ready === 'boolean'
        || typeof data?.model_loaded === 'boolean' || typeof data?.ok === 'boolean'
        || ['ok','online','healthy','ready','running'].includes(String(data?.status).toLowerCase()))) continue;
      if (data.ok === false) return {ok:false,url:base,status:'Server error',error:'Health check failed'};
      return {ok:true,url:base,endpoint:p,data,latency:Date.now()-start};
    } catch (err) {
      if (err instanceof SyntaxError) continue;
      const status = controller.signal.aborted ? 'Timeout' : 'Disconnected';
      return {ok:false,url:base,status,error:status};
    } finally { clearTimeout(timer); }
  }
  return {ok:false,url:base,status:'Invalid response',error:'No supported health response'};
}

function normalizeProbabilities(data) {
  const src = data?.percentages || data?.probabilities || data?.probs || data?.scores || null;
  if (!src || typeof src !== 'object') return null;
  const out = {};
  let found = 0;
  for (const [rawKey, rawVal] of Object.entries(src)) {
    const v = Number(rawVal);
    if (Number.isNaN(v)) continue;
    const mapped = parseValidGrade(rawKey);
    if (!mapped) continue;
    const frac = v > 1 ? v / 100 : v;
    out[mapped] = (out[mapped] || 0) + frac;
    found++;
  }
  if (found === 0) return null;
  GRADES.forEach(k => { if (typeof out[k] !== 'number') out[k] = 0; });
  return out;
}

function normalizeBbox(raw) {
  if (!raw) return null;
  if (Array.isArray(raw) && raw.length >= 4) {
    const nums = raw.slice(0, 4).map(Number);
    if (nums.every(n => Number.isFinite(n))) return nums;
  }
  if (typeof raw === 'object') {
    const { x1, y1, x2, y2, x, y, w, h, width, height } = raw;
    if ([x1, y1, x2, y2].every(v => typeof v === 'number' && Number.isFinite(v))) {
      return [x1, y1, x2, y2];
    }
    const bw = typeof w === 'number' ? w : width;
    const bh = typeof h === 'number' ? h : height;
    if ([x, y, bw, bh].every(v => typeof v === 'number' && Number.isFinite(v))) {
      return [x, y, x + bw, y + bh];
    }
  }
  return null;
}

function normalizeKernels(rawKernels) {
  if (!Array.isArray(rawKernels)) return null;
  const out = [];
  for (let i = 0; i < rawKernels.length; i++) {
    const k = rawKernels[i];
    if (!k || typeof k !== 'object') continue;
    const rawLabel = k.grade ?? k.class ?? k.label ?? k.predicted_class ?? k.prediction;
    const parsedGrade = parseValidGrade(rawLabel);
    if (!parsedGrade) continue;
    let conf = Number(k.confidence ?? k.score ?? k.probability);
    if (Number.isNaN(conf)) conf = null;
    else {
      if (conf > 1) conf = conf / 100;
      conf = Math.max(0, Math.min(1, conf));
    }
    const bbox = normalizeBbox(k.bbox ?? k.box ?? k.rect ?? k);
    out.push({
      id: k.id ?? (i + 1),
      grade: parsedGrade,
      rawLabel: String(rawLabel),
      confidence: conf,
      bbox,
    });
  }
  return out;
}

export function parsePredictionPayload(data, base, fallbackOriginalImg = null) {
  if (!data || typeof data !== 'object') {
    throw new Error('Malformed API response payload');
  }

  const rawConf = data.avg_confidence ?? data.confidence ?? data.score ?? data.probability;
  let c = rawConf !== undefined && rawConf !== null ? Number(rawConf) : null;
  if (c !== null && !Number.isFinite(c)) c = null;
  if (c !== null) {
    if (c > 1) c = c / 100;
    c = Math.max(0, Math.min(1, c));
  }

  // Clean original image (primary visual for Result, History, and Zoom)
  const originalImg =
    resolvePiUrl(base, data.image_url || data.original_image_url) ||
    (data.capture_id ? piCaptureImageUrl(base, data.capture_id) : null) ||
    fallbackOriginalImg ||
    null;

  // Optional annotated image kept only for internal/research debugging
  const annotatedImg =
    toDataUri(data.preview_base64 || data.annotated_base64) ||
    resolvePiUrl(base, data.preview_url || data.annotated_image_url || data.annotated_url) ||
    null;

  const img = originalImg || annotatedImg || null;
  const rawKernelsArr = data.kernels || data.detections || data.predictions;
  const kernels = Array.isArray(rawKernelsArr) ? normalizeKernels(rawKernelsArr) : null;

  const grading = evaluateSampleGrading({
    counts: data.counts || null,
    kernels,
    avgConfidence: c,
  });

  const rawGrade = data.grade ?? data.predicted_class ?? data.class ?? data.label ?? data.prediction;
  const parsedBackendGrade = rawGrade !== undefined && rawGrade !== null ? parseValidGrade(rawGrade) : null;
  if (!grading.countsAvailable && rawGrade == null) {
    throw new Error('Pi response contains no classification or kernel counts');
  }
  if (rawGrade !== undefined && rawGrade !== null && !parsedBackendGrade && !grading.countsAvailable) {
    throw new Error(`Invalid classification label from server: ${String(rawGrade)}`);
  }

  let g = null;
  if (grading.countsAvailable) {
    g = grading.dominantClass;
  } else {
    g = parsedBackendGrade;
  }

  let p = null;
  if (grading.countsAvailable && !grading.isUnsuccessful && grading.classPercentages) {
    p = {};
    GRADES.forEach(cls => {
      p[cls] = (grading.classPercentages[cls] || 0) / 100;
    });
  } else {
    p = normalizeProbabilities(data);
  }

  const imageWidth = Number(data.image_width ?? data.width ?? data.image_size?.[0]);
  const imageHeight = Number(data.image_height ?? data.height ?? data.image_size?.[1]);

  return {
    g,
    c,
    rv: c !== null ? c < 0.75 : false,
    img,
    annotatedImg,
    originalImg,
    p,
    model: data.model || 'YOLO26n',
    price: null,
    priceSource: null,
    reason: data.reason || data.explanation || null,
    defects: Array.isArray(data.defects) ? data.defects : null,
    captureId: data.capture_id || null,
    gradeShare: grading.countsAvailable ? grading.dominantClassShare : (typeof data.grade_share === 'number' ? data.grade_share : null),
    total: grading.countsAvailable ? grading.totalKernels : (typeof data.total_kernels === 'number' ? data.total_kernels : (typeof data.total === 'number' ? data.total : null)),
    counts: grading.counts,
    classPercentages: grading.classPercentages,
    dominantClass: grading.dominantClass,
    dominantClassShare: grading.dominantClassShare,
    tiedClasses: grading.tiedClasses,
    isAmbiguous: grading.isAmbiguous,
    isUnsuccessful: grading.isUnsuccessful,
    defectCount: grading.defectCount,
    defectRate: grading.defectRate,
    defectWarning: grading.defectWarning,
    rescanRecommended: grading.rescanRecommended,
    captureQuality: data.quality || null,
    kernels,
    imageWidth: Number.isFinite(imageWidth) && imageWidth > 0 ? imageWidth : null,
    imageHeight: Number.isFinite(imageHeight) && imageHeight > 0 ? imageHeight : null,
    fromPi: true,
  };
}

/**
 * Step 2 of Pi flow: POST /capture
 * Grabs a full-res photo, runs quality checks, and returns capture_id + image_url + quality.
 */
export async function captureFromPi(baseUrl, options = {}) {
  const base = normalizeUrl(baseUrl);
  try {
    const res = await fetchWithTimeout(
      `${base}/capture`,
      { method: 'POST', headers: { Accept: 'application/json' }, signal: options.signal },
      20000
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.error || `Capture failed (HTTP ${res.status})` };
    }
    if (data?.capture_id == null || !String(data.capture_id).trim()) {
      return { ok:false, error:'Pi capture response is missing the capture ID' };
    }
    const imageUrl = resolvePiUrl(base, data.image_url) || piCaptureImageUrl(base, data.capture_id);
    return {
      ok: true,
      captureId: data.capture_id,
      imageUrl,
      quality: data.quality || null,
    };
  } catch (err) {
    return {
      ok: false,
      aborted: Boolean(options.signal?.aborted),
      error: err?.name === 'AbortError' ? 'Pi capture timed out' : (err?.message || 'Cannot reach Pi 4'),
    };
  }
}

/**
 * Step 4 of Pi flow: POST /analyze {"capture_id": "...", "preview": false}
 * Crops kernels, classifies with YOLO26n, and returns majority grade with clean original image.
 */
export async function analyzeCaptureOnPi(baseUrl, captureId, options = {}) {
  const base = normalizeUrl(baseUrl);
  try {
    const res = await fetchWithTimeout(
      `${base}/analyze`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ capture_id: captureId, preview: false }),
        signal: options.signal,
      },
      45000
    );
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, error: data?.error || `Analyze failed (HTTP ${res.status})` };
    }
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Malformed JSON response from Pi 4' };
    }
    return {
      ok: true,
      result: parsePredictionPayload(data, base, options.originalImg || piCaptureImageUrl(base, captureId)),
    };
  } catch (err) {
    return {
      ok: false,
      aborted: Boolean(options.signal?.aborted),
      error: err?.name === 'AbortError' ? 'Pi analysis timed out' : (err?.message || 'Cannot reach Pi 4'),
    };
  }
}

/**
 * One-shot helper if captureId wasn't captured beforehand: POST /capture -> POST /analyze.
 */
export async function scanFromPi(baseUrl, options = {}) {
  const cap = await captureFromPi(baseUrl, options);
  if (!cap.ok) return cap;
  return analyzeCaptureOnPi(baseUrl, cap.captureId, { ...options, originalImg: cap.imageUrl });
}
