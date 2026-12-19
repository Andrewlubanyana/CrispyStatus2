/* ==========================================================
   CRISPY STATUS — v23 — Single proper encode, sized for WhatsApp
   ========================================================== */

/* ======================== CONFIG ======================== */
var CONFIG = {
    maxDuration: 30,
    maxFileSize: 500,
    // WhatsApp re-compresses Status videos, so every lossy step we add stacks
    // on top of its own. The default therefore encodes at a very high bitrate
    // (near-transparent) at 720p/30 fps: WhatsApp gets a clean, already-sized
    // file and our step costs almost nothing. The test profiles below are for
    // finding a size WhatsApp leaves untouched (see QUALITY_PROFILES).
    quality: {
        shortSide: 720,        // WhatsApp Status tops out at 720p
        maxFps: 30,
        crf: 16,               // visual quality target (lower = sharper)
        maxrate: '10000k',
        bufsize: '20000k',
        preset: 'faster',      // better quality per bit than 'superfast'
        profile: 'high',       // better detail than 'main' at the same size
        level: '3.1',
        gop: 60,
        audioBitrate: '128k',
        audioRate: 44100,
        audioChannels: 2,
    },
    // Optional look applied before encoding. Off by default: in testing,
    // sharpening made results worse once WhatsApp re-compressed them,
    // because the extra fine detail is exactly what its encoder smears.
    enhance: {
        sharpen: 0,            // unsharp-mask strength (0 = off, ~1 = strong)
        contrast: 1,
        saturation: 1,
    },
    watermark: {
        text: 'crispystatus.com',
        fontSize: 28,
        opacity: 0.9,
        padding: 14,
        bgOpacity: 0.4,
        bgPadH: 14,
        bgPadV: 8,
        borderRadius: 6,
    },
    cdnUrls: [
        'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd',
        'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd',
    ],
    ratingPromptAfter: 3,
    wmFreeHours: 24,
    adCountdownSeconds: 5,
};

/* ======================== TEST PROFILES ======================== */
// Open the site with ?test in the address (e.g. crispystatus.com/?test) to get
// a picker for these. Post each result to Status and compare: the goal is to
// find the highest bitrate WhatsApp leaves untouched. Downloaded files are
// named after the profile (crispy-status-B-4mbps.mp4) so they're easy to tell
// apart. Without ?test the app always uses profile A.
var QUALITY_PROFILES = {
    A: { label: 'A · Max quality (10 Mbps)', file: 'A-10mbps', crf: 16, maxrate: '10000k', enhance: { sharpen: 0, contrast: 1, saturation: 1 } },
    B: { label: 'B · 4 Mbps',               file: 'B-4mbps',  crf: 19, maxrate: '4000k',  enhance: { sharpen: 0, contrast: 1, saturation: 1 } },
    C: { label: 'C · 2.5 Mbps',             file: 'C-2.5mbps', crf: 21, maxrate: '2500k', enhance: { sharpen: 0, contrast: 1, saturation: 1 } },
    D: { label: 'D · 1.5 Mbps',             file: 'D-1.5mbps', crf: 23, maxrate: '1500k', enhance: { sharpen: 0, contrast: 1, saturation: 1 } },
    E: { label: 'E · 4 Mbps + sharpen (old)', file: 'E-4mbps-sharp', crf: 19, maxrate: '4000k', enhance: { sharpen: 0.55, contrast: 1.04, saturation: 1.08 } },
};
var TEST_MODE = /[?&]test\b/.test(location.search);
var activeProfile = 'A';

function applyProfile(key) {
    var p = QUALITY_PROFILES[key] || QUALITY_PROFILES.A;
    activeProfile = QUALITY_PROFILES[key] ? key : 'A';
    CONFIG.quality.crf = p.crf;
    CONFIG.quality.maxrate = p.maxrate;
    CONFIG.quality.bufsize = (parseInt(p.maxrate, 10) * 2) + 'k';
    CONFIG.enhance = Object.assign({}, p.enhance);
    log('Profile ' + activeProfile + ': ' + p.label);
}

function outputFileName(ext) {
    var k = state.outputProfile || activeProfile;
    return 'crispy-status' + (TEST_MODE ? '-' + QUALITY_PROFILES[k].file : '') + '.' + ext;
}

function setupTestModeUI() {
    if (!TEST_MODE) return;
    var anchor = document.getElementById('wm-setting');
    if (!anchor) return;
    var box = document.createElement('div');
    box.className = 'wm-setting';
    var label = document.createElement('span');
    label.textContent = '🧪 Test version';
    var select = document.createElement('select');
    select.style.cssText = 'font:inherit;padding:6px 8px;border-radius:8px;background:#1b1b33;color:#fff;border:1px solid #444;max-width:60%';
    Object.keys(QUALITY_PROFILES).forEach(function(k) {
        var o = document.createElement('option'); o.value = k; o.textContent = QUALITY_PROFILES[k].label; select.appendChild(o);
    });
    var saved = localStorage.getItem('crispy_test_profile');
    if (saved && QUALITY_PROFILES[saved]) select.value = saved;
    applyProfile(select.value);
    select.addEventListener('change', function() { localStorage.setItem('crispy_test_profile', select.value); applyProfile(select.value); });
    box.appendChild(label); box.appendChild(select);
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
}

var FUN_MESSAGES = [
    '🍳 Frying up the pixels…', '✨ Sharpening every frame…',
    '🧹 Sweeping away the blur…', '👨‍🍳 Almost gourmet quality…',
    '🧂 Adding a pinch of clarity…', '🎨 Painting in HD…',
    '🔥 Turning up the crispness…', '💎 Polishing your masterpiece…',
    '🎯 Fine-tuning the details…', '🚀 Almost there…',
    '📐 Optimizing every pixel…', '🏆 Making it Status-worthy…',
    '📏 Sizing it just right for WhatsApp…', '⚡ Encoding in true H.264…',
];

var QUALITY_TIPS = [
    { icon: '🎯', title: 'Turn on HD if WhatsApp offers it', text: 'When posting, tap the HD button at the top if you see it. Standard quality shrinks your video further.' },
    { icon: '📱', title: 'Post directly to Status', text: 'Open WhatsApp → Status → pick the crispy video. Don\'t use any other app or editor to open it first.' },
    { icon: '🚫', title: 'Never re-edit after download', text: 'Any trimming, filtering, or editing will re-compress your video and destroy the quality.' },
    { icon: '📂', title: 'Use the actual downloaded file', text: 'Don\'t screen-record, screenshot, or forward the video. Always use the original downloaded MP4.' },
    { icon: '⚡', title: 'Post immediately after download', text: 'Some phones re-compress gallery videos over time. Post to Status right after downloading.' },
    { icon: '🔄', title: 'Don\'t forward the Status', text: 'When someone forwards your Status, WhatsApp compresses it again. Share the original file instead.' },
    { icon: '📶', title: 'Use Wi-Fi when posting', text: 'WhatsApp may compress more aggressively on mobile data. Use Wi-Fi for best upload quality.' },
];

/* ======================== STATE ======================== */
var state = {
    file: null, objectUrl: null, duration: 0, trimStart: 0,
    originalSize: 0, videoWidth: 0, videoHeight: 0, isPortrait: true,
    outputBlob: null, outputUrl: null, outputSize: 0,
    ffmpeg: null, ffmpegReady: false, processing: false,
    cancelled: false, tipsShown: false, installPrompt: null,
    hasWatermark: true,
    wakeLock: null, notifPermission: 'default', wasHidden: false,
    processStartTime: 0,
    silentAudioCtx: null, silentAudioSource: null,
    pipCanvas: null, pipCtx: null, pipVideo: null, pipStream: null,
    pipActive: false, pipUpdateTimer: null, pipProgress: 0, pipStatusText: 'Starting…',
    beforeFrameURL: null, afterFrameURL: null,
    etaSamples: [], wmAdTimer: null, compareDragging: false,
    hwEncoderUsed: false,
};

/* ======================== LOGGING ======================== */
function log(m, d) { var t = new Date().toISOString().substr(11, 12); if (d !== undefined) console.log('[Crispy ' + t + '] ' + m, d); else console.log('[Crispy ' + t + '] ' + m); }
function logError(m, e) { console.error('[Crispy ERROR] ' + m, e); }

/* ======================== DOM ======================== */
function $(id) { return document.getElementById(id); }
var els = {};
function initEls() {
    var ids = ['home-screen','trim-screen','processing-screen','done-screen','upload-btn','file-input','trim-back-btn','trim-video','play-preview-btn','trim-slider','trim-window','trim-start-time','trim-end-time','trim-file-name','trim-file-dur','trim-dur-label','trim-continue-btn','processing-status','progress-fill','progress-text','fun-tip','cancel-btn','bg-notice','done-preview','done-play-btn','stat-before','stat-after','stat-saved','download-btn','share-btn','tips-section','tips-list','new-video-btn','error-modal','error-msg','error-close-btn','install-prompt','install-yes','install-dismiss','confetti-canvas','processing-eta','wm-toggle-btn','wm-setting','wm-label','wm-ad-modal','wm-ad-done-btn','wm-ad-cancel-btn','wm-countdown-fill','wm-countdown-text','compare-section','compare-container','compare-before','compare-after','compare-handle','quality-score','quality-score-num','quality-score-desc','rating-modal','rating-love-btn','rating-improve-btn','rating-count','feedback-modal','feedback-text','feedback-send-btn','feedback-skip-btn'];
    ids.forEach(function(id) { els[id.replace(/-([a-z])/g, function(_, c) { return c.toUpperCase(); })] = $(id); });
}

/* ======================== CACHE ======================== */
var CACHE_DB = 'crispy-cache', CACHE_STORE = 'files';
function openCacheDB() { return new Promise(function(res, rej) { var r = indexedDB.open(CACHE_DB, 1); r.onupgradeneeded = function(e) { if (!e.target.result.objectStoreNames.contains(CACHE_STORE)) e.target.result.createObjectStore(CACHE_STORE); }; r.onsuccess = function(e) { res(e.target.result); }; r.onerror = function() { rej(r.error); }; }); }
function getCached(k) { return openCacheDB().then(function(db) { return new Promise(function(res) { var r = db.transaction(CACHE_STORE, 'readonly').objectStore(CACHE_STORE).get(k); r.onsuccess = function() { res(r.result || null); }; r.onerror = function() { res(null); }; }); }).catch(function() { return null; }); }
function setCache(k, d) { return openCacheDB().then(function(db) { return new Promise(function(res) { var tx = db.transaction(CACHE_STORE, 'readwrite'); tx.objectStore(CACHE_STORE).put(d, k); tx.oncomplete = function() { res(); }; tx.onerror = function() { res(); }; }); }).catch(function() {}); }
async function toBlobURL(url, mimeType) { var ck = url.split('/').pop(); try { var c = await getCached(ck); if (c) { log('⚡ Cached: ' + ck); return URL.createObjectURL(new Blob([c], { type: mimeType })); } } catch (e) {} log('⬇️ Download: ' + ck); var r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); var buf = await r.arrayBuffer(); try { await setCache(ck, buf); } catch (e) {} return URL.createObjectURL(new Blob([buf], { type: mimeType })); }

/* ======================== PIP ======================== */
function isMobile() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent); }
function isPiPSupported() { try { return !!(document.pictureInPictureEnabled && HTMLVideoElement.prototype.requestPictureInPicture); } catch (e) { return false; } }
function drawPipFrame() { var c = state.pipCanvas, x = state.pipCtx; if (!c || !x) return; var w = c.width, h = c.height, p = state.pipProgress; x.fillStyle = '#0B0B1A'; x.fillRect(0, 0, w, h); x.font = '36px serif'; x.textAlign = 'center'; x.fillText('🍳', w / 2, 42); x.font = '600 14px sans-serif'; x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillText(state.pipStatusText, w / 2, 68); var bx = 30, by = 90, bw = w - 60, bh = 16, br = 8; x.fillStyle = 'rgba(255,255,255,0.1)'; roundRect(x, bx, by, bw, bh, br); x.fill(); if (p > 0) { var fw = Math.max(bh, (bw * p) / 100); var g = x.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#FF6B35'); g.addColorStop(1, '#FF3366'); x.fillStyle = g; roundRect(x, bx, by, fw, bh, br); x.fill(); } x.font = '800 28px sans-serif'; x.fillStyle = '#FFF'; x.fillText(p + '%', w / 2, 140); x.font = '500 10px sans-serif'; x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillText('crispystatus.com', w / 2, 170); }
function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
async function startPiP() { if (!isPiPSupported()) return false; try { state.pipCanvas = document.createElement('canvas'); state.pipCanvas.width = 320; state.pipCanvas.height = 180; state.pipCtx = state.pipCanvas.getContext('2d'); state.pipProgress = 0; state.pipStatusText = 'Starting…'; drawPipFrame(); if (typeof state.pipCanvas.captureStream !== 'function') return false; state.pipStream = state.pipCanvas.captureStream(10); state.pipVideo = document.createElement('video'); state.pipVideo.srcObject = state.pipStream; state.pipVideo.muted = true; state.pipVideo.playsInline = true; state.pipVideo.style.cssText = 'position:fixed;opacity:0;pointer-events:none;width:1px;height:1px;bottom:0;left:0;z-index:-1'; document.body.appendChild(state.pipVideo); await state.pipVideo.play(); await state.pipVideo.requestPictureInPicture(); state.pipActive = true; state.pipUpdateTimer = setInterval(drawPipFrame, 500); state.pipVideo.addEventListener('leavepictureinpicture', function() { state.pipActive = false; }); return true; } catch (e) { cleanupPiP(); return false; } }
function updatePiP(p, t) { state.pipProgress = p; if (t) state.pipStatusText = t; if (state.pipActive) drawPipFrame(); }
function showPiPDone() { if (!state.pipActive || !state.pipCtx) return; var x = state.pipCtx, w = state.pipCanvas.width; x.fillStyle = '#0B0B1A'; x.fillRect(0, 0, w, state.pipCanvas.height); x.font = '48px serif'; x.textAlign = 'center'; x.fillText('✅', w / 2, 70); x.font = '800 20px sans-serif'; x.fillStyle = '#22D67F'; x.fillText('Video is Crispy!', w / 2, 110); setTimeout(closePiP, 3000); }
function closePiP() { try { if (document.pictureInPictureElement) document.exitPictureInPicture(); } catch (e) {} cleanupPiP(); }
function cleanupPiP() { if (state.pipUpdateTimer) { clearInterval(state.pipUpdateTimer); state.pipUpdateTimer = null; } if (state.pipVideo) { try { state.pipVideo.pause(); } catch (e) {} if (state.pipVideo.srcObject) { try { state.pipVideo.srcObject.getTracks().forEach(function(t) { t.stop(); }); } catch (e) {} state.pipVideo.srcObject = null; } if (state.pipVideo.parentNode) state.pipVideo.parentNode.removeChild(state.pipVideo); state.pipVideo = null; } state.pipStream = null; state.pipCanvas = null; state.pipCtx = null; state.pipActive = false; }

/* ======================== BACKGROUND ======================== */
function startSilentAudio() { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; state.silentAudioCtx = new A(); var b = state.silentAudioCtx.createBuffer(1, state.silentAudioCtx.sampleRate * 2, state.silentAudioCtx.sampleRate); var c = b.getChannelData(0); for (var i = 0; i < c.length; i++) c[i] = (Math.random() - 0.5) * 0.00001; var s = state.silentAudioCtx.createBufferSource(); s.buffer = b; s.loop = true; var g = state.silentAudioCtx.createGain(); g.gain.value = 0.001; s.connect(g); g.connect(state.silentAudioCtx.destination); s.start(); state.silentAudioSource = s; } catch (e) {} }
function stopSilentAudio() { try { if (state.silentAudioSource) state.silentAudioSource.stop(); } catch (e) {} try { if (state.silentAudioCtx) state.silentAudioCtx.close(); } catch (e) {} state.silentAudioSource = null; state.silentAudioCtx = null; }
async function acquireWakeLock() { if (!('wakeLock' in navigator)) return; try { state.wakeLock = await navigator.wakeLock.request('screen'); state.wakeLock.addEventListener('release', function() { if (state.processing) acquireWakeLock(); }); } catch (e) {} }
async function releaseWakeLock() { if (state.wakeLock) { try { await state.wakeLock.release(); } catch (e) {} state.wakeLock = null; } }
async function requestNotificationPermission() { if (!('Notification' in window)) return; state.notifPermission = Notification.permission === 'granted' ? 'granted' : Notification.permission === 'denied' ? 'denied' : 'default'; }
async function askNotificationPermission() { if (!('Notification' in window)) return; if (Notification.permission !== 'default') { state.notifPermission = Notification.permission; return; } try { state.notifPermission = await Notification.requestPermission(); } catch (e) {} }
function sendNotification(t, b) { if (state.notifPermission !== 'granted' || document.visibilityState === 'visible') return; try { var n = new Notification(t, { body: b, tag: 'crispy-status', vibrate: [200, 100, 200] }); n.onclick = function() { window.focus(); n.close(); }; } catch (e) {} }
function setupVisibilityHandler() { document.addEventListener('visibilitychange', function() { if (document.visibilityState === 'hidden') { state.wasHidden = true; if (state.processing) acquireWakeLock(); } else { if (state.wasHidden && state.processing) showToast('Still crisping… 🍳', 'info', 2000); if (state.wasHidden && !state.processing && state.outputUrl) showToast('Your video is ready! 🔥', 'success'); state.wasHidden = false; } }); }
function setupFreezeHandler() { try { document.addEventListener('freeze', function() {}); document.addEventListener('resume', function() { if (state.processing) showToast('Resumed ▶️', 'info', 2000); }); } catch (e) {} }

/* ======================== UI ======================== */
function showScreen(id) { document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active', 'screen-enter'); }); var e = $(id); if (e) e.classList.add('active', 'screen-enter'); window.scrollTo({ top: 0, behavior: 'instant' }); if (!history.state || history.state.screen !== id) history.pushState({ screen: id }, '', ''); }
function showToast(m, t, d) { t = t || 'info'; d = d || 3000; var c = $('toast-container'); if (!c) return; var el = document.createElement('div'); el.className = 'toast ' + t; var ic = { success: '✅', error: '❌', info: '💡' }; el.innerHTML = '<span class="toast-icon">' + (ic[t] || '💡') + '</span><span>' + m + '</span>'; c.appendChild(el); setTimeout(function() { el.classList.add('toast-out'); el.addEventListener('animationend', function() { el.remove(); }); }, d); }
function haptic(s) { try { if (navigator.vibrate) navigator.vibrate({ light: [12], medium: [25], heavy: [50], success: [15, 50, 15] }[s || 'light'] || [12]); } catch (e) {} }
function showError(t, m) { try { var h = $('error-heading'); if (h) h.textContent = t; if (els.errorMsg) els.errorMsg.textContent = m; if (els.errorModal) els.errorModal.classList.remove('hidden'); haptic('heavy'); } catch (e) { alert(t + ': ' + m); } }
function hideError() { if (els.errorModal) els.errorModal.classList.add('hidden'); }
function fireConfetti() { if (!els.confettiCanvas) return; var cv = els.confettiCanvas, cx = cv.getContext('2d'); cv.width = window.innerWidth; cv.height = window.innerHeight; var cl = ['#FF6B35', '#FF3366', '#8B5CF6', '#22D67F', '#FBBF24', '#06B6D4', '#fff'], ps = []; for (var i = 0; i < 90; i++) ps.push({ x: cv.width / 2 + (Math.random() - 0.5) * 100, y: cv.height * 0.35, vx: (Math.random() - 0.5) * 18, vy: Math.random() * -20 - 8, sz: Math.random() * 8 + 4, c: cl[Math.floor(Math.random() * cl.length)], r: Math.random() * 360, rs: (Math.random() - 0.5) * 12, g: 0.4 + Math.random() * 0.2, o: 1, sh: Math.random() > 0.5 ? 'c' : 'r' }); var f = 0; function d() { cx.clearRect(0, 0, cv.width, cv.height); ps.forEach(function(p) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= 0.99; p.r += p.rs; p.o = Math.max(0, 1 - f / 150); cx.save(); cx.globalAlpha = p.o; cx.translate(p.x, p.y); cx.rotate(p.r * Math.PI / 180); cx.fillStyle = p.c; if (p.sh === 'c') { cx.beginPath(); cx.arc(0, 0, p.sz / 2, 0, Math.PI * 2); cx.fill(); } else cx.fillRect(-p.sz / 2, -p.sz / 2, p.sz, p.sz); cx.restore(); }); f++; if (f < 150) requestAnimationFrame(d); else cx.clearRect(0, 0, cv.width, cv.height); } requestAnimationFrame(d); }

/* ======================== SPRINT 1 FEATURES ======================== */
function captureFrame(v) { var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); return c.toDataURL('image/jpeg', 0.92); }
function simulateWhatsAppCompression(dataURL) { return new Promise(function(resolve) { var img = new Image(); img.onload = function() { var c1 = document.createElement('canvas'); c1.width = Math.round(img.width * 0.35); c1.height = Math.round(img.height * 0.35); c1.getContext('2d').drawImage(img, 0, 0, c1.width, c1.height); var compressed = c1.toDataURL('image/jpeg', 0.12); var img2 = new Image(); img2.onload = function() { var c2 = document.createElement('canvas'); c2.width = img.width; c2.height = img.height; c2.getContext('2d').drawImage(img2, 0, 0, c2.width, c2.height); resolve(c2.toDataURL('image/jpeg', 0.9)); }; img2.src = compressed; }; img.src = dataURL; }); }
function captureBeforeFrame() { var v = els.trimVideo; if (!v || !v.videoWidth) return; v.currentTime = Math.min(state.duration * 0.25, 2); v.onseeked = function() { var orig = captureFrame(v); simulateWhatsAppCompression(orig).then(function(d) { state.beforeFrameURL = d; }).catch(function() { state.beforeFrameURL = orig; }); v.onseeked = null; }; }
function captureAfterFrame() { var v = els.donePreview; if (!v || !v.videoWidth) return; v.currentTime = Math.min(v.duration * 0.25, 2); v.onseeked = function() { state.afterFrameURL = captureFrame(v); showComparison(); v.onseeked = null; }; }
function showComparison() { if (!state.beforeFrameURL || !state.afterFrameURL) return; if (els.compareSection) els.compareSection.style.display = 'block'; if (els.compareBefore) els.compareBefore.src = state.beforeFrameURL; if (els.compareAfter) els.compareAfter.src = state.afterFrameURL; updateComparePosition(50); }
function updateComparePosition(pct) { pct = Math.max(5, Math.min(95, pct)); if (els.compareBefore) els.compareBefore.style.clipPath = 'inset(0 ' + (100 - pct) + '% 0 0)'; if (els.compareHandle) els.compareHandle.style.left = pct + '%'; }
function setupComparisonDrag() { var c = els.compareContainer; if (!c) return; function gp(e) { var r = c.getBoundingClientRect(); var cx = e.touches ? e.touches[0].clientX : e.clientX; return ((cx - r.left) / r.width) * 100; } c.addEventListener('mousedown', function(e) { e.preventDefault(); state.compareDragging = true; updateComparePosition(gp(e)); }); document.addEventListener('mousemove', function(e) { if (state.compareDragging) { e.preventDefault(); updateComparePosition(gp(e)); } }); document.addEventListener('mouseup', function() { state.compareDragging = false; }); c.addEventListener('touchstart', function(e) { e.preventDefault(); state.compareDragging = true; updateComparePosition(gp(e)); }, { passive: false }); c.addEventListener('touchmove', function(e) { if (state.compareDragging) { e.preventDefault(); updateComparePosition(gp(e)); } }, { passive: false }); c.addEventListener('touchend', function() { state.compareDragging = false; }); }
function updateETA(pct) { if (!els.processingEta || pct < 3) { if (els.processingEta) els.processingEta.textContent = ''; return; } var elapsed = (Date.now() - state.processStartTime) / 1000; var remaining = Math.max(0, (elapsed / (pct / 100)) - elapsed); state.etaSamples.push(remaining); if (state.etaSamples.length > 5) state.etaSamples.shift(); var avg = Math.ceil(state.etaSamples.reduce(function(a, b) { return a + b; }, 0) / state.etaSamples.length); if (avg <= 0 || pct >= 98) els.processingEta.textContent = 'Almost done…'; else if (avg < 60) els.processingEta.textContent = 'About ' + avg + ' second' + (avg > 1 ? 's' : '') + ' remaining'; else els.processingEta.textContent = 'About ' + Math.ceil(avg / 60) + ' min remaining'; if (state.pipActive && avg > 0 && pct < 98) state.pipStatusText = pct + '% — ' + avg + 's'; }
function clearETA() { state.etaSamples = []; if (els.processingEta) els.processingEta.textContent = ''; }
function isWatermarkFree() { var u = localStorage.getItem('crispy_wm_free_until'); return u && Date.now() < parseInt(u, 10); }
function grantWatermarkFree() { localStorage.setItem('crispy_wm_free_until', String(Date.now() + CONFIG.wmFreeHours * 3600000)); state.hasWatermark = false; updateWatermarkUI(); }
function updateWatermarkUI() { if (!els.wmToggleBtn) return; els.wmToggleBtn.textContent = state.hasWatermark ? 'ON' : 'OFF'; els.wmToggleBtn.className = 'wm-toggle ' + (state.hasWatermark ? 'on' : 'off'); }
function showWatermarkAdModal() { if (!els.wmAdModal) return; els.wmAdModal.classList.remove('hidden'); var db = els.wmAdDoneBtn; if (db) { db.classList.remove('ready'); db.disabled = true; } if (els.wmCountdownFill) els.wmCountdownFill.style.width = '0%'; if (els.wmCountdownText) els.wmCountdownText.textContent = CONFIG.adCountdownSeconds + 's remaining'; var secs = CONFIG.adCountdownSeconds, elapsed = 0; if (state.wmAdTimer) clearInterval(state.wmAdTimer); state.wmAdTimer = setInterval(function() { elapsed++; if (els.wmCountdownFill) els.wmCountdownFill.style.width = (elapsed / secs * 100) + '%'; var rem = secs - elapsed; if (els.wmCountdownText) els.wmCountdownText.textContent = rem > 0 ? rem + 's remaining' : 'Ready!'; if (elapsed >= secs) { clearInterval(state.wmAdTimer); if (db) { db.classList.add('ready'); db.disabled = false; } } }, 1000); }
function hideWatermarkAdModal() { if (els.wmAdModal) els.wmAdModal.classList.add('hidden'); if (state.wmAdTimer) { clearInterval(state.wmAdTimer); state.wmAdTimer = null; } }
function getDownloadCount() { return parseInt(localStorage.getItem('crispy_downloads') || '0', 10); }
function incrementDownloadCount() { var c = getDownloadCount() + 1; localStorage.setItem('crispy_downloads', String(c)); return c; }
function shouldShowRatingPrompt(c) { return !localStorage.getItem('crispy_rated') && c === CONFIG.ratingPromptAfter; }
function showRatingPrompt(c) { if (els.ratingCount) els.ratingCount.textContent = String(c); if (els.ratingModal) els.ratingModal.classList.remove('hidden'); }
function hideRatingPrompt() { if (els.ratingModal) els.ratingModal.classList.add('hidden'); }
function showFeedbackModal() { hideRatingPrompt(); if (els.feedbackModal) els.feedbackModal.classList.remove('hidden'); }
function hideFeedbackModal() { if (els.feedbackModal) els.feedbackModal.classList.add('hidden'); }
function calculateQualityScore() { var s = 55, mb = state.outputSize / (1024 * 1024); if (mb <= 2) s += 30; else if (mb <= 3) s += 25; else if (mb <= 4) s += 20; else if (mb <= 5) s += 12; else s += 5; var r = state.outputSize / state.originalSize; if (r < 0.15) s += 15; else if (r < 0.3) s += 12; else if (r < 0.5) s += 8; else s += 4; s = Math.min(99, Math.max(70, s)); var d = s >= 92 ? 'WhatsApp won\'t re-compress 🎯' : s >= 82 ? 'Excellent for Status ✨' : s >= 72 ? 'Great quality 👍' : 'Good for Status'; return { score: s, desc: d }; }
function showQualityScore() { var qs = calculateQualityScore(); if (els.qualityScore) els.qualityScore.style.display = 'flex'; if (els.qualityScoreNum) els.qualityScoreNum.textContent = qs.score + '/100'; if (els.qualityScoreDesc) els.qualityScoreDesc.textContent = qs.desc; }

/* ======================== FILE HANDLING ======================== */
function handleFileSelect(file) {
    log('File:', { name: file.name, size: formatBytes(file.size), type: file.type });
    var isVideoExt = file.name.match(/\.(mp4|mov|avi|mkv|webm|3gp|hevc)$/i);
    var isVideoMime = file.type && file.type.startsWith('video/');
    
    if (!isVideoExt && !isVideoMime) { 
        showError('Not a video', 'Please select a valid video file.'); 
        return; 
    }
    
    if (file.size > CONFIG.maxFileSize * 1024 * 1024) { showError('File too large', 'Max ' + CONFIG.maxFileSize + ' MB.'); return; }
    if (file.size < 10000) { showError('File too small', 'Too small.'); return; }
    
    cleanup(); state.file = file; state.originalSize = file.size; state.objectUrl = URL.createObjectURL(file);
    setButtonLoading(els.uploadBtn, true); els.trimVideo.src = state.objectUrl;
    
    els.trimVideo.onloadedmetadata = function() {
        setButtonLoading(els.uploadBtn, false); state.duration = els.trimVideo.duration;
        state.videoWidth = els.trimVideo.videoWidth; state.videoHeight = els.trimVideo.videoHeight;
        state.isPortrait = state.videoHeight >= state.videoWidth; captureBeforeFrame();
        if (isNaN(state.duration) || state.duration < 0.5) { showError('Invalid video', 'Could not read.'); return; }
        if (state.duration > CONFIG.maxDuration) { setupTrimmer(); showScreen('trim-screen'); }
        else { state.trimStart = 0; startProcessing(); }
    };
    
    els.trimVideo.onerror = function() { 
        setButtonLoading(els.uploadBtn, false); 
        showError('Unsupported format', 'Your browser cannot play this codec (likely an HEVC iPhone video). Try a standard MP4.'); 
    };
}
function setButtonLoading(b, l) { if (!b) return; if (l) b.classList.add('loading'); else b.classList.remove('loading'); }

/* ======================== TRIMMER ======================== */
function setupTrimmer() { var ms = Math.max(0, state.duration - CONFIG.maxDuration), cd = Math.min(CONFIG.maxDuration, state.duration); els.trimSlider.min = 0; els.trimSlider.max = ms; els.trimSlider.value = 0; els.trimSlider.step = 0.1; state.trimStart = 0; els.trimFileName.textContent = truncateFilename(state.file.name, 25); els.trimFileDur.textContent = formatTime(state.duration) + ' total'; els.trimDurLabel.textContent = Math.round(cd) + 's selected'; updateTrimUI(); els.playPreviewBtn.classList.remove('hide'); els.playPreviewBtn.textContent = '▶'; els.trimVideo.pause(); els.trimVideo.currentTime = 0; }
function updateTrimUI() { var s = parseFloat(els.trimSlider.value), d = state.duration, cd = Math.min(CONFIG.maxDuration, d); els.trimWindow.style.width = (cd / d) * 100 + '%'; els.trimWindow.style.left = (s / d) * 100 + '%'; els.trimStartTime.textContent = formatTime(s); els.trimEndTime.textContent = formatTime(s + cd); state.trimStart = s; }

/* ======================== OUTPUT SIZE ======================== */
// Scale so the short side is at most 720 px (never upscale), keep aspect
// ratio, and round to even numbers as H.264 requires.
function getOutputSize(srcW, srcH) {
    var even = function(n) { return Math.max(2, Math.round(n / 2) * 2); };
    var shortSide = Math.min(srcW, srcH);
    var target = Math.min(CONFIG.quality.shortSide, shortSide);
    var scale = target / shortSide;
    return { w: even(srcW * scale), h: even(srcH * scale) };
}

/* ======================== WATERMARK ======================== */
// The watermark is drawn on a transparent canvas, saved as a PNG and laid
// over the video by FFmpeg's overlay filter. (FFmpeg's drawtext filter
// crashes in the WASM build, so text is drawn by the browser instead.)
function drawWatermarkOnCanvas(ctx, w, h) {
    var wm = CONFIG.watermark;
    var fontSize = Math.max(14, Math.round(h * 0.04));
    ctx.font = '700 ' + fontSize + 'px sans-serif';
    var textWidth = ctx.measureText(wm.text).width;
    var padH = 10, padV = 6, radius = 4;
    var boxW = textWidth + padH * 2;
    var boxH = fontSize + padV * 2;
    var boxX = wm.padding;
    var boxY = h - wm.padding - boxH;

    ctx.fillStyle = 'rgba(0, 0, 0, ' + wm.bgOpacity + ')';
    ctx.beginPath();
    ctx.moveTo(boxX + radius, boxY);
    ctx.lineTo(boxX + boxW - radius, boxY);
    ctx.quadraticCurveTo(boxX + boxW, boxY, boxX + boxW, boxY + radius);
    ctx.lineTo(boxX + boxW, boxY + boxH - radius);
    ctx.quadraticCurveTo(boxX + boxW, boxY + boxH, boxX + boxW - radius, boxY + boxH);
    ctx.lineTo(boxX + radius, boxY + boxH);
    ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - radius);
    ctx.lineTo(boxX, boxY + radius);
    ctx.quadraticCurveTo(boxX, boxY, boxX + radius, boxY);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = 'rgba(255, 255, 255, ' + wm.opacity + ')';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(wm.text, boxX + padH, boxY + boxH / 2 + 1);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
}


function makeWatermarkPNG(w, h) {
    var canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    drawWatermarkOnCanvas(canvas.getContext('2d'), w, h);
    return new Promise(function(resolve, reject) {
        canvas.toBlob(function(b) {
            if (!b) return reject(new Error('WATERMARK_FAILED'));
            b.arrayBuffer().then(function(buf) { resolve(new Uint8Array(buf)); }, reject);
        }, 'image/png');
    });
}

/* ======================== FAST ENCODER (WebCodecs) ======================== */
// Uses the device's built-in H.264 encoder through WebCodecs. The video plays
// once (muted); each decoded frame is scaled to 720p, watermarked and fed to a
// real VideoEncoder with a fixed bitrate and keyframe spacing, so it runs at
// roughly the speed of the clip instead of minutes of WASM encoding.
// Output is locked to a constant 30 fps: frames land on fixed 1/30 s slots
// taken from the source's own timestamps (a missed frame repeats the previous
// one), so sound stays in sync. FFmpeg then only wraps the H.264 stream in an
// MP4 and adds the audio, which takes seconds.
// High profile first: same file size, noticeably better detail. Falls back to
// Main, then Baseline, on encoders that lack it.
var AVC_CODECS = ['avc1.64001F', 'avc1.640028', 'avc1.4D401F', 'avc1.42E01F']; // High 3.1, High 4.0, Main 3.1, Baseline 3.1

/* ======================== GPU ENHANCE (sharpen + colour) ======================== */
// Runs an unsharp mask plus a small contrast/saturation lift on the GPU via
// WebGL, so it costs almost nothing per frame. Returns null if WebGL is
// unavailable, in which case frames are encoded unenhanced.
function createEnhancer(w, h) {
    var e = CONFIG.enhance;
    var canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    var gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return null;
    var vs = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
    var fs = 'precision highp float;varying vec2 uv;uniform sampler2D t;uniform vec2 px;uniform float amt,con,sat;' +
        'void main(){vec3 c=texture2D(t,uv).rgb;' +
        'vec3 b=(texture2D(t,uv+vec2(px.x,0.)).rgb+texture2D(t,uv-vec2(px.x,0.)).rgb+texture2D(t,uv+vec2(0.,px.y)).rgb+texture2D(t,uv-vec2(0.,px.y)).rgb)*.25;' +
        'vec3 s=c+amt*(c-b);' +
        's=(s-.5)*con+.5;' +
        'float l=dot(s,vec3(.2126,.7152,.0722));s=mix(vec3(l),s,sat);' +
        'gl_FragColor=vec4(clamp(s,0.,1.),1.);}';
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    try {
        var prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
        gl.useProgram(prog);
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(prog, 'p');
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        var tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform2f(gl.getUniformLocation(prog, 'px'), 1 / w, 1 / h);
        gl.uniform1f(gl.getUniformLocation(prog, 'amt'), e.sharpen);
        gl.uniform1f(gl.getUniformLocation(prog, 'con'), e.contrast);
        gl.uniform1f(gl.getUniformLocation(prog, 'sat'), e.saturation);
        gl.viewport(0, 0, w, h);
    } catch (err) {
        logError('Enhancer disabled', err.message);
        return null;
    }
    return {
        canvas: canvas,
        // Takes the scaled 2D canvas, writes the enhanced image to this canvas.
        apply: function(src) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            return canvas;
        },
    };
}

async function getFastEncoderConfig(w, h) {
    if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
    if (!('requestVideoFrameCallback' in HTMLVideoElement.prototype)) return null;
    var bitrate = parseInt(CONFIG.quality.maxrate, 10) * 1000;
    // Prefer the hardware encoder (fast); a software one is still a proper
    // encoder, just slower.
    var accels = ['prefer-hardware', 'no-preference'];
    for (var a = 0; a < accels.length; a++) {
        for (var i = 0; i < AVC_CODECS.length; i++) {
            var cfg = {
                codec: AVC_CODECS[i], width: w, height: h,
                bitrate: bitrate, bitrateMode: 'variable', framerate: CONFIG.quality.maxFps,
                hardwareAcceleration: accels[a], avc: { format: 'annexb' },
            };
            try {
                var s = await VideoEncoder.isConfigSupported(cfg);
                if (s.supported) return s.config;
            } catch (e) {}
        }
    }
    return null;
}

async function encodeVideoFast(clipDuration, useWatermark) {
    var size = getOutputSize(state.videoWidth, state.videoHeight);
    var cfg = await getFastEncoderConfig(size.w, size.h);
    if (!cfg) throw new Error('FAST_UNSUPPORTED');
    log('⚡ Fast encoder: ' + cfg.codec + ' ' + size.w + 'x' + size.h + ' @ ' + cfg.bitrate + ' bps');

    // Start loading FFmpeg in parallel; it's only needed for the final step.
    var ffmpegLoad = state.ffmpegReady ? Promise.resolve() : loadFFmpeg();
    ffmpegLoad.catch(function() {});

    var chunks = [], encError = null;
    var encoder = new VideoEncoder({
        output: function(chunk) {
            var buf = new Uint8Array(chunk.byteLength);
            chunk.copyTo(buf);
            chunks.push(buf);
        },
        error: function(e) { encError = e; },
    });
    encoder.configure(cfg);

    var canvas = document.createElement('canvas');
    canvas.width = size.w; canvas.height = size.h;
    var ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    var enhancer = CONFIG.enhance.sharpen > 0 || CONFIG.enhance.contrast !== 1 || CONFIG.enhance.saturation !== 1 ? createEnhancer(size.w, size.h) : null;
    var frameSource = canvas;
    log('Enhance: ' + (enhancer ? 'GPU sharpen ' + CONFIG.enhance.sharpen : 'off'));

    var video = document.createElement('video');
    video.muted = true; video.playsInline = true; video.setAttribute('playsinline', '');
    video.preload = 'auto'; video.src = state.objectUrl;
    function withTimeout(p, ms, code) {
        return Promise.race([p, new Promise(function(_, rej) { setTimeout(function() { rej(new Error(code)); }, ms); })]);
    }
    await withTimeout(new Promise(function(res, rej) { video.onloadedmetadata = res; video.onerror = function() { rej(new Error('VIDEO_LOAD_FAILED')); }; }), 15000, 'FAST_LOAD_TIMEOUT');
    if (state.trimStart > 0) {
        video.currentTime = state.trimStart;
        await withTimeout(new Promise(function(res) { video.onseeked = res; }), 15000, 'FAST_SEEK_TIMEOUT');
    }

    var fps = CONFIG.quality.maxFps, slotUs = 1e6 / fps;
    var start = state.trimStart, end = start + clipDuration;
    var totalSlots = Math.max(1, Math.round(clipDuration * fps));
    var nextSlot = 0, haveImage = false;
    updateStatus('Encoding in true H.264… ⚡');

    function emitUpTo(lastSlot) {
        for (; nextSlot <= lastSlot && nextSlot < totalSlots; nextSlot++) {
            var frame = new VideoFrame(frameSource, { timestamp: Math.round(nextSlot * slotUs), duration: Math.round(slotUs) });
            encoder.encode(frame, { keyFrame: nextSlot % CONFIG.quality.gop === 0 });
            frame.close();
        }
    }

    await new Promise(function(resolve, reject) {
        var done = false;
        function finish() { if (done) return; done = true; try { video.pause(); } catch (e) {} resolve(); }
        function onFrame(now, meta) {
            if (done) return;
            if (state.cancelled) { done = true; video.pause(); return reject(new Error('CANCELLED')); }
            if (encError) { done = true; video.pause(); return reject(encError); }
            var t = meta.mediaTime - start;
            if (t >= clipDuration) return finish();
            if (t >= -0.001) {
                // This frame covers the slots from its own time onwards; first
                // fill any earlier slots we missed with the previous image.
                var slot = Math.max(0, Math.round(t * fps));
                if (haveImage) emitUpTo(slot - 1);
                ctx.drawImage(video, 0, 0, size.w, size.h);
                if (useWatermark) drawWatermarkOnCanvas(ctx, size.w, size.h);
                frameSource = enhancer ? enhancer.apply(canvas) : canvas;
                haveImage = true;
                emitUpTo(slot);
                setProgress(Math.min(90, Math.round(t / clipDuration * 90)));
            }
            video.requestVideoFrameCallback(onFrame);
        }
        video.onended = finish;
        // Safety net: never wait much longer than the clip itself.
        setTimeout(function() { if (!done) { if (haveImage) finish(); else { done = true; video.pause(); reject(new Error('FAST_STALLED')); } } }, (clipDuration * 3 + 15) * 1000);
        video.requestVideoFrameCallback(onFrame);
        video.play().catch(function() { done = true; reject(new Error('AUTOPLAY_BLOCKED')); });
    });

    // Pad to the full clip length with the last image (the final frame or two).
    if (haveImage) emitUpTo(totalSlots - 1);
    log('⚡ Playback done: ' + nextSlot + ' frames, encoder queue ' + encoder.encodeQueueSize);
    await encoder.flush();
    encoder.close();
    try { video.removeAttribute('src'); video.load(); } catch (e) {}
    if (encError) throw encError;
    if (nextSlot < 2 || !chunks.length) throw new Error('FAST_NO_FRAMES');

    var total = chunks.reduce(function(n, c) { return n + c.byteLength; }, 0);
    var h264 = new Uint8Array(total), off = 0;
    chunks.forEach(function(c) { h264.set(c, off); off += c.byteLength; });
    chunks = null;
    log('⚡ Encoded ' + nextSlot + ' frames (' + formatBytes(total) + ')');

    // Wrap the H.264 stream in an MP4 and add the original audio as AAC.
    // The video is copied as-is, so this takes seconds.
    updateStatus('Adding sound… 🔊');
    try {
        await ffmpegLoad;
        var q = CONFIG.quality;
        await state.ffmpeg.writeFile('v.h264', h264);
        await state.ffmpeg.writeFile('input', new Uint8Array(await state.file.arrayBuffer()));
        var exit = await state.ffmpeg.exec(['-y',
            '-fflags', '+genpts', '-f', 'h264', '-framerate', String(fps), '-i', 'v.h264',
            '-ss', String(start), '-t', String(clipDuration), '-i', 'input',
            '-map', '0:v:0', '-map', '1:a:0?', '-c:v', 'copy',
            '-c:a', 'aac', '-b:a', q.audioBitrate, '-ar', String(q.audioRate), '-ac', String(q.audioChannels),
            '-movflags', '+faststart', 'out.mp4']);
        if (exit !== 0) throw new Error('MUX_FAILED');
        var od = await state.ffmpeg.readFile('out.mp4');
        ['v.h264', 'input', 'out.mp4'].forEach(function(f) { state.ffmpeg.deleteFile(f).catch(function() {}); });
        if (!od || od.byteLength < 1000) throw new Error('OUTPUT_EMPTY');
        return new Blob([od.buffer], { type: 'video/mp4' });
    } catch (e) {
        if (state.cancelled) throw new Error('CANCELLED');
        logError('Final MP4 step failed', e.message);
        throw new Error('FAST_MUX_FAILED');
    }
}

/* ======================== ENCODER (FFmpeg fallback) ======================== */
// Software H.264 encode for devices without WebCodecs. The old phone path played the
// video and screen-recorded a canvas, which added an extra lossy generation,
// dropped frames and could produce WebM — all of which made WhatsApp's own
// compression hit even harder.
async function encodeVideo(clipDuration, useWatermark) {
    updateStatus('Loading engine… 🔧');
    if (!state.ffmpegReady) await loadFFmpeg();
    if (state.cancelled) throw new Error('CANCELLED');

    updateStatus('Reading video… 📖');
    var fd = new Uint8Array(await state.file.arrayBuffer());
    await state.ffmpeg.writeFile('input', fd);

    var q = CONFIG.quality;
    var size = getOutputSize(state.videoWidth, state.videoHeight);
    var en = CONFIG.enhance;
    var scale = 'scale=' + size.w + ':' + size.h + ':flags=lanczos,setsar=1' +
        (en.sharpen > 0 ? ',unsharp=5:5:' + en.sharpen + ':5:5:0' : '') +
        ',eq=contrast=' + en.contrast + ':saturation=' + en.saturation;
    log('Output: ' + size.w + 'x' + size.h + ', CRF ' + q.crf + ', max ' + q.maxrate + ', watermark ' + (useWatermark ? 'on' : 'off'));

    var cmd = ['-y', '-ss', String(state.trimStart), '-i', 'input'];
    if (useWatermark) {
        try {
            await state.ffmpeg.writeFile('wm.png', await makeWatermarkPNG(size.w, size.h));
            cmd.push('-i', 'wm.png', '-filter_complex', '[0:v]' + scale + '[v];[v][1:v]overlay=0:0[out]', '-map', '[out]');
        } catch (e) {
            logError('Watermark skipped', e.message);
            cmd.push('-vf', scale, '-map', '0:v:0');
        }
    } else {
        cmd.push('-vf', scale, '-map', '0:v:0');
    }
    cmd.push('-map', '0:a:0?', '-t', String(clipDuration),
        '-fpsmax', String(q.maxFps),
        '-c:v', 'libx264', '-preset', q.preset, '-crf', String(q.crf),
        '-maxrate', q.maxrate, '-bufsize', q.bufsize,
        '-profile:v', q.profile, '-level', q.level, '-pix_fmt', 'yuv420p', '-g', String(q.gop),
        '-c:a', 'aac', '-b:a', q.audioBitrate, '-ar', String(q.audioRate), '-ac', String(q.audioChannels),
        '-movflags', '+faststart', 'output.mp4');

    updateStatus('Processing perfect frames… 🍳');
    var exit = await state.ffmpeg.exec(cmd);
    if (state.cancelled) throw new Error('CANCELLED');
    if (exit !== 0) throw new Error('FFMPEG_ERROR');
    var od = await state.ffmpeg.readFile('output.mp4');
    if (!od || od.byteLength < 1000) throw new Error('OUTPUT_EMPTY');
    ['input', 'wm.png', 'output.mp4'].forEach(function(f) { state.ffmpeg.deleteFile(f).catch(function() {}); });
    return new Blob([od.buffer], { type: 'video/mp4' });
}

/* ======================== FFMPEG FALLBACK ======================== */
async function loadFFmpeg() { if (state.ffmpegReady) return; if (typeof FFmpegWASM === 'undefined') throw new Error('SCRIPT_NOT_LOADED'); state.ffmpeg = new FFmpegWASM.FFmpeg(); state.ffmpeg.on('log', function(e) { console.log('[FFmpeg]', e.message); }); state.ffmpeg.on('progress', function(e) { var p = Math.min(Math.round(e.progress * 100), 100); if (p > 0) setProgress(p); }); var loaded = false; for (var i = 0; i < CONFIG.cdnUrls.length; i++) { try { updateStatus('Loading engine… ⬇️'); var core = await toBlobURL(CONFIG.cdnUrls[i] + '/ffmpeg-core.js', 'text/javascript'); var wasm = await toBlobURL(CONFIG.cdnUrls[i] + '/ffmpeg-core.wasm', 'application/wasm'); updateStatus('Starting engine… 🔧'); await state.ffmpeg.load({ coreURL: core, wasmURL: wasm }); loaded = true; break; } catch (e) { logError('CDN fail', e.message); } } if (!loaded) throw new Error('ENGINE_LOAD_FAILED'); state.ffmpegReady = true; }

/* ======================== PROCESSING ======================== */
async function startProcessing() {
    if (state.processing) return;
    state.processing = true; state.cancelled = false;
    state.processStartTime = Date.now(); state.etaSamples = [];
    state.hasWatermark = !isWatermarkFree();
    state.hwEncoderUsed = false;
    showScreen('processing-screen'); setProgress(0); clearETA(); startFunMessages();
    await acquireWakeLock(); startSilentAudio();
    var pip = false;
    if (isMobile() && isPiPSupported()) try { pip = await startPiP(); } catch (e) {}
    if (state.notifPermission === 'default') try { await askNotificationPermission(); } catch (e) {}
    showBgNotice();
    var clipDur = Math.min(CONFIG.maxDuration, state.duration);
    try {
        updatePiP(0, 'Processing…');
        state.outputProfile = activeProfile;
        var blob;
        try {
            blob = await encodeVideoFast(clipDur, state.hasWatermark);
        } catch (fastErr) {
            if (fastErr.message === 'CANCELLED') throw fastErr;
            log('Fast encoder not used (' + fastErr.message + ') — using FFmpeg');
            setProgress(0);
            blob = await encodeVideo(clipDur, state.hasWatermark);
        }
        if (state.cancelled) throw new Error('CANCELLED');
        state.outputBlob = blob;
        state.outputUrl = URL.createObjectURL(blob);
        state.outputSize = blob.size;

        var sizeMB = state.outputSize / (1024 * 1024);
        var elapsed = ((Date.now() - state.processStartTime) / 1000).toFixed(1);
        log('');
        log('╔══════════════════════════════════════╗');
        log('║              RESULTS                 ║');
        log('╠══════════════════════════════════════╣');
        log('║ Time: ' + elapsed + 's');
        log('║ Size: ' + sizeMB.toFixed(2) + 'MB');
        log('║ Watermark: ' + (state.hasWatermark ? 'yes' : 'no'));
        log('╚══════════════════════════════════════╝');
        setProgress(100);
        await releaseWakeLock(); stopSilentAudio(); showPiPDone();
        sendNotification('🔥 Video is crispy!', 'Done in ' + elapsed + 's.');
        haptic('success'); showDone();
    } catch (err) {
        stopFunMessages(); clearETA(); await releaseWakeLock(); stopSilentAudio(); closePiP();
        if (err.message === 'CANCELLED') { showToast('Cancelled', 'info'); showScreen('home-screen'); return; }
        logError('Failed', err); sendNotification('😬 Failed', 'Tap to retry.');
        var t = 'Processing Failed', m = '';
        switch (err.message) {
            case 'SCRIPT_NOT_LOADED': t = 'Engine Not Loaded'; m = 'Refresh and check internet.'; break;
            case 'ENGINE_LOAD_FAILED': t = 'Download Failed'; m = 'Check internet.'; break;
            case 'FFMPEG_ERROR': case 'MEDIARECORDER_FAILED': case 'MEDIARECORDER_ERROR':
                t = 'Video Issue'; m = 'Try a different MP4.'; break;
            case 'OUTPUT_READ_FAILED': case 'OUTPUT_EMPTY': t = 'Processing Error'; m = 'Try shorter video.'; break;
            default: m = 'Try a different video.';
        }
        showError(t, m); showScreen('home-screen');
    } finally { state.processing = false; stopFunMessages(); clearETA(); hideBgNotice(); }
}
function cancelProcessing() { state.cancelled = true; releaseWakeLock(); stopSilentAudio(); closePiP(); showToast('Cancelling…', 'info', 2000); }
function showBgNotice() { if (els.bgNotice) els.bgNotice.classList.remove('hidden'); }
function hideBgNotice() { if (els.bgNotice) els.bgNotice.classList.add('hidden'); }

/* ======================== PROGRESS ======================== */
function setProgress(pct) { if (els.progressFill) els.progressFill.style.width = pct + '%'; if (els.progressText) els.progressText.textContent = pct + ' %'; if (state.processing) document.title = pct + '% — Crispy Status'; updatePiP(pct, pct < 95 ? 'Encoding…' : 'Almost done…'); updateETA(pct); }
function updateStatus(m) { if (!els.processingStatus) return; els.processingStatus.style.opacity = '0'; setTimeout(function() { els.processingStatus.textContent = m; els.processingStatus.style.opacity = '1'; }, 150); }
var funTimer = null, funIdx = 0;
function startFunMessages() { funIdx = 0; funTimer = setInterval(function() { funIdx = (funIdx + 1) % FUN_MESSAGES.length; if (els.funTip) els.funTip.textContent = FUN_MESSAGES[funIdx]; }, 3500); }
function stopFunMessages() { clearInterval(funTimer); document.title = 'Crispy Status — Sharp WhatsApp Status. Every Time.'; }

/* ======================== DONE ======================== */
function showDone() {
    if (els.statBefore) els.statBefore.textContent = formatBytes(state.originalSize);
    if (els.statAfter) els.statAfter.textContent = formatBytes(state.outputSize);
    var saved = Math.max(0, Math.round((1 - state.outputSize / state.originalSize) * 100));
    if (els.statSaved) els.statSaved.textContent = saved > 0 ? ('-' + saved + '%') : '✨ optimized';
    if (state.outputUrl && els.donePreview) { els.donePreview.src = state.outputUrl; if (els.donePlayBtn) { els.donePlayBtn.classList.remove('hide'); els.donePlayBtn.textContent = '▶'; } els.donePreview.onloadeddata = function() { setTimeout(captureAfterFrame, 300); els.donePreview.onloadeddata = null; }; }
    showQualityScore();
    if (els.compareSection) els.compareSection.style.display = 'none';
    state.tipsShown = false; if (els.tipsSection) els.tipsSection.classList.add('hidden'); if (els.tipsList) els.tipsList.innerHTML = '';
    showScreen('done-screen'); setTimeout(fireConfetti, 300);
}

/* ======================== DOWNLOAD & SHARE ======================== */
function downloadVideo() {
    if (!state.outputUrl) return; haptic('medium');
    var ext = (state.outputBlob && state.outputBlob.type && state.outputBlob.type.includes('webm')) ? 'webm' : 'mp4';
    var a = document.createElement('a'); a.href = state.outputUrl; a.download = outputFileName(ext);
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    
    showToast('Video saved! Post it to Status now 🔥', 'success');

    var c = incrementDownloadCount(); if (shouldShowRatingPrompt(c)) setTimeout(function() { showRatingPrompt(c); }, 2500);
    if (!state.tipsShown) { state.tipsShown = true; setTimeout(showTips, 600); }
}

function shareToWhatsApp() {
    if (!state.outputBlob) return; haptic('medium');
    
    if (navigator.canShare) {
        var ext = state.outputBlob.type.includes('webm') ? 'webm' : 'mp4';
        var f = new File([state.outputBlob], outputFileName(ext), { type: state.outputBlob.type });
        if (navigator.canShare({ files: [f] })) {
            navigator.share({ files: [f] }).then(function() { 
                showToast('Shared! 🚀', 'success'); 
                var c = incrementDownloadCount(); 
                if (shouldShowRatingPrompt(c)) setTimeout(function() { showRatingPrompt(c); }, 2500); 
            }).catch(function() {});
            return;
        }
    }
    downloadVideo();
}

function showTips() { if (!els.tipsSection || !els.tipsList) return; els.tipsSection.classList.remove('hidden'); els.tipsList.innerHTML = ''; QUALITY_TIPS.forEach(function(t) { var c = document.createElement('div'); c.className = 'tip-card'; c.innerHTML = '<span class="tip-icon">' + t.icon + '</span><div class="tip-content"><strong>' + t.title + '</strong><p>' + t.text + '</p></div>'; els.tipsList.appendChild(c); }); setTimeout(function() { els.tipsSection.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 350); }

/* ======================== PWA ======================== */
function setupInstallPrompt() { window.addEventListener('beforeinstallprompt', function(e) { e.preventDefault(); state.installPrompt = e; if (!localStorage.getItem('crispy_install_dismissed')) setTimeout(function() { if (els.installPrompt) els.installPrompt.classList.remove('hidden'); }, 5000); }); if (els.installYes) els.installYes.addEventListener('click', async function() { if (!state.installPrompt) return; await state.installPrompt.prompt(); state.installPrompt = null; if (els.installPrompt) els.installPrompt.classList.add('hidden'); showToast('Installed! 📲', 'success'); }); if (els.installDismiss) els.installDismiss.addEventListener('click', function() { if (els.installPrompt) els.installPrompt.classList.add('hidden'); localStorage.setItem('crispy_install_dismissed', 'true'); }); }

/* ======================== UTILITIES ======================== */
function formatBytes(b) { if (b < 1024) return b + ' B'; if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB'; return (b / (1024 * 1024)).toFixed(1) + ' MB'; }
function formatTime(s) { return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
function truncateFilename(n, mx) { if (n.length <= mx) return n; var e = n.split('.').pop(); return n.substring(0, mx - e.length - 3) + '….' + e; }
function cleanup() { if (state.objectUrl) URL.revokeObjectURL(state.objectUrl); if (state.outputUrl) URL.revokeObjectURL(state.outputUrl); state.objectUrl = null; state.outputUrl = null; state.outputBlob = null; state.file = null; state.tipsShown = false; state.videoWidth = 0; state.videoHeight = 0; state.hasWatermark = !isWatermarkFree(); state.beforeFrameURL = null; state.afterFrameURL = null; state.hwEncoderUsed = false; if (els.fileInput) els.fileInput.value = ''; if (els.donePreview) els.donePreview.src = ''; if (els.trimVideo) els.trimVideo.src = ''; if (els.compareSection) els.compareSection.style.display = 'none'; if (els.qualityScore) els.qualityScore.style.display = 'none'; }
function setupBackButton() { window.addEventListener('popstate', function() { if (state.processing) { history.pushState({ screen: 'processing-screen' }, '', ''); showToast('Cancel first.', 'info'); return; } var c = document.querySelector('.screen.active'); if (c) { if (c.id === 'trim-screen') { if (els.trimVideo) els.trimVideo.pause(); showScreen('home-screen'); } else if (c.id === 'done-screen') { cleanup(); showScreen('home-screen'); } else showScreen('home-screen'); } }); }
function setupBeforeUnload() { window.addEventListener('beforeunload', function(e) { if (state.processing) { e.preventDefault(); e.returnValue = ''; } }); }

/* ======================== EVENTS ======================== */
function bindEvents() {
    if (els.uploadBtn) els.uploadBtn.addEventListener('click', function() { haptic('light'); if (els.fileInput) els.fileInput.click(); });
    if (els.fileInput) els.fileInput.addEventListener('change', function(e) { var f = e.target.files && e.target.files[0]; if (f) handleFileSelect(f); });
    if (els.trimBackBtn) els.trimBackBtn.addEventListener('click', function() { haptic('light'); if (els.trimVideo) els.trimVideo.pause(); showScreen('home-screen'); });
    if (els.trimSlider) { var sd; els.trimSlider.addEventListener('input', function() { updateTrimUI(); clearTimeout(sd); sd = setTimeout(function() { if (els.trimVideo) els.trimVideo.currentTime = state.trimStart; }, 60); }); }
    if (els.playPreviewBtn) els.playPreviewBtn.addEventListener('click', function() { haptic('light'); var v = els.trimVideo; if (!v) return; if (v.paused) { v.currentTime = state.trimStart; v.muted = false; v.play(); els.playPreviewBtn.textContent = '⏸'; els.playPreviewBtn.classList.add('hide'); var sa = state.trimStart + CONFIG.maxDuration, stop = function() { if (v.currentTime >= sa) { v.pause(); v.removeEventListener('timeupdate', stop); els.playPreviewBtn.textContent = '▶'; els.playPreviewBtn.classList.remove('hide'); } }; v.addEventListener('timeupdate', stop); } else { v.pause(); els.playPreviewBtn.textContent = '▶'; els.playPreviewBtn.classList.remove('hide'); } });
    if (els.trimVideo) els.trimVideo.addEventListener('click', function() { if (els.playPreviewBtn) els.playPreviewBtn.click(); });
    if (els.trimContinueBtn) els.trimContinueBtn.addEventListener('click', function() { haptic('medium'); if (els.trimVideo) els.trimVideo.pause(); startProcessing(); });
    if (els.cancelBtn) els.cancelBtn.addEventListener('click', function() { haptic('light'); cancelProcessing(); });
    if (els.donePlayBtn) els.donePlayBtn.addEventListener('click', function() { haptic('light'); var v = els.donePreview; if (!v) return; if (v.paused) { v.play(); els.donePlayBtn.classList.add('hide'); } else { v.pause(); els.donePlayBtn.classList.remove('hide'); } });
    if (els.donePreview) { els.donePreview.addEventListener('click', function() { if (els.donePlayBtn) els.donePlayBtn.click(); }); els.donePreview.addEventListener('ended', function() { if (els.donePlayBtn) { els.donePlayBtn.classList.remove('hide'); els.donePlayBtn.textContent = '▶'; } }); }
    if (els.downloadBtn) els.downloadBtn.addEventListener('click', downloadVideo);
    if (els.shareBtn) els.shareBtn.addEventListener('click', shareToWhatsApp);
    if (els.newVideoBtn) els.newVideoBtn.addEventListener('click', function() { haptic('light'); cleanup(); showScreen('home-screen'); });
    if (els.errorCloseBtn) els.errorCloseBtn.addEventListener('click', function() { haptic('light'); hideError(); showScreen('home-screen'); });
    if (els.errorModal) els.errorModal.addEventListener('click', function(e) { if (e.target === els.errorModal) hideError(); });
    if (els.wmToggleBtn) els.wmToggleBtn.addEventListener('click', function() { haptic('light'); if (state.hasWatermark) showWatermarkAdModal(); else { state.hasWatermark = true; localStorage.removeItem('crispy_wm_free_until'); updateWatermarkUI(); showToast('Watermark enabled 🏷️', 'info', 2000); } });
    if (els.wmAdDoneBtn) els.wmAdDoneBtn.addEventListener('click', function() { haptic('success'); grantWatermarkFree(); hideWatermarkAdModal(); showToast('Watermark removed for 24h! ✨', 'success'); });
    if (els.wmAdCancelBtn) els.wmAdCancelBtn.addEventListener('click', function() { haptic('light'); hideWatermarkAdModal(); });
    if (els.wmAdModal) els.wmAdModal.addEventListener('click', function(e) { if (e.target === els.wmAdModal) hideWatermarkAdModal(); });
    if (els.ratingLoveBtn) els.ratingLoveBtn.addEventListener('click', function() { haptic('success'); localStorage.setItem('crispy_rated', 'love'); hideRatingPrompt(); showToast('Thank you! ❤️🔥', 'success', 4000); });
    if (els.ratingImproveBtn) els.ratingImproveBtn.addEventListener('click', function() { haptic('light'); localStorage.setItem('crispy_rated', 'improve'); showFeedbackModal(); });
    if (els.ratingModal) els.ratingModal.addEventListener('click', function(e) { if (e.target === els.ratingModal) { localStorage.setItem('crispy_rated', 'dismissed'); hideRatingPrompt(); } });
    if (els.feedbackSendBtn) els.feedbackSendBtn.addEventListener('click', function() { haptic('success'); hideFeedbackModal(); showToast('Thanks! 🙏', 'success'); });
    if (els.feedbackSkipBtn) els.feedbackSkipBtn.addEventListener('click', function() { haptic('light'); hideFeedbackModal(); });
    if (els.feedbackModal) els.feedbackModal.addEventListener('click', function(e) { if (e.target === els.feedbackModal) hideFeedbackModal(); });
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape') { if (els.errorModal && !els.errorModal.classList.contains('hidden')) hideError(); if (els.wmAdModal && !els.wmAdModal.classList.contains('hidden')) hideWatermarkAdModal(); if (els.ratingModal && !els.ratingModal.classList.contains('hidden')) { localStorage.setItem('crispy_rated', 'dismissed'); hideRatingPrompt(); } if (els.feedbackModal && !els.feedbackModal.classList.contains('hidden')) hideFeedbackModal(); } });
    window.addEventListener('resize', function() { if (els.confettiCanvas) { els.confettiCanvas.width = window.innerWidth; els.confettiCanvas.height = window.innerHeight; } });
    setupComparisonDrag();
}

function registerSW() { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function() {}); }
function preloadFFmpeg() {
    setTimeout(function() { if (!state.ffmpegReady) { log('Preloading FFmpeg…'); loadFFmpeg().then(function() { log('Preload ✅'); }).catch(function(e) { log('Preload fail: ' + e.message); }); } }, 3000);
}

/* ======================== INIT ======================== */
function init() {
    log('');
    log('╔══════════════════════════════════════════╗');
    log('║  CRISPY STATUS v23                       ║');
    log('║  720p H.264 encode, WhatsApp-sized       ║');
    log('╚══════════════════════════════════════════╝');
    if (typeof WebAssembly === 'undefined') { alert('Browser not supported.'); return; }
    initEls(); setupTestModeUI();
    try { bindEvents(); } catch (e) { logError('bindEvents', e); return; }
    state.hasWatermark = !isWatermarkFree(); updateWatermarkUI();
    registerSW(); setupInstallPrompt(); setupBackButton(); setupBeforeUnload();
    setupVisibilityHandler(); setupFreezeHandler(); requestNotificationPermission();
    showScreen('home-screen'); preloadFFmpeg();
    if (els.confettiCanvas) { els.confettiCanvas.width = window.innerWidth; els.confettiCanvas.height = window.innerHeight; }
    log('✅ Ready');
}

init();
