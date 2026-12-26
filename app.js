// ======================================
// MEDIAPIPE BODY POSE DETECTION
// ======================================

let poseLandmarker = null;
let poseAnimationId = null;
let latestPose = null;
let poseLoading = false;

const poseConnections = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [27, 29],
  [29, 31],
  [28, 30],
  [30, 32],
];
let currentFacingMode = "environment";
let availableCameras = [];
function setPoseStatus(message, state = "loading") {
  const text = document.querySelector("#poseStatusText");
  const indicator = document.querySelector(".pose-indicator");

  if (text) text.textContent = message;
  if (indicator) indicator.dataset.state = state;
}

async function initializePoseDetection() {
  if (poseLandmarker || poseLoading) return;

  poseLoading = true;
  setPoseStatus("Loading body detection model...", "loading");

  try {
    const vision =
      await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/vision_bundle.mjs");

    const fileset = await vision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm",
    );

    const modelUrl =
      "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

    const options = {
      baseOptions: {
        modelAssetPath: modelUrl,
        delegate: "CPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    };

    poseLandmarker = await vision.PoseLandmarker.createFromOptions(
      fileset,
      options,
    );

    setPoseStatus(
      "Body detection ready. Stand inside the camera frame.",
      "ready",
    );
  } catch (error) {
    console.error("MediaPipe initialization failed:", error);
    setPoseStatus(
      "Body detection unavailable. Check your internet connection and reload.",
      "error",
    );
    poseLandmarker = null;
  } finally {
    poseLoading = false;
  }
}

function drawPoseLandmarks(result) {
  const video = document.querySelector("#camera");
  const canvas = document.querySelector("#poseCanvas");

  if (!video || !canvas || !video.videoWidth) return;

  const ctx = canvas.getContext("2d");

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const landmarks = result?.landmarks?.[0];

  if (!landmarks) {
    latestPose = null;
    setPoseStatus(
      "No body detected. Stand farther back and face the camera.",
      "error",
    );
    return;
  }

  latestPose = landmarks;

  // Draw body connections
  ctx.lineWidth = Math.max(3, canvas.width * 0.004);
  ctx.strokeStyle = "#8ff0b0";

  for (const [start, end] of poseConnections) {
    const a = landmarks[start];
    const b = landmarks[end];

    if (!a || !b) continue;

    if ((a.visibility ?? 1) < 0.4 || (b.visibility ?? 1) < 0.4) {
      continue;
    }

    ctx.beginPath();
    ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
    ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
    ctx.stroke();
  }

  // Draw landmarks
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#2f8051";
  ctx.lineWidth = 2;

  landmarks.forEach((point) => {
    if ((point.visibility ?? 1) < 0.4) return;

    ctx.beginPath();
    ctx.arc(
      point.x * canvas.width,
      point.y * canvas.height,
      Math.max(3, canvas.width * 0.005),
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.stroke();
  });

  setPoseStatus("Body detected. Keep your full body visible.", "ready");
}

function runPoseDetection() {
  if (!stream || !poseLandmarker) return;

  const video = document.querySelector("#camera");

  if (video && video.readyState >= 2) {
    try {
      const result = poseLandmarker.detectForVideo(video, performance.now());

      drawPoseLandmarks(result);
    } catch (error) {
      console.error("Pose detection error:", error);
      setPoseStatus(
        "Pose detection error. Check the browser console.",
        "error",
      );
    }
  }

  poseAnimationId = requestAnimationFrame(runPoseDetection);
}

function stopPoseDetection() {
  if (poseAnimationId) {
    cancelAnimationFrame(poseAnimationId);
    poseAnimationId = null;
  }

  latestPose = null;

  const canvas = document.querySelector("#poseCanvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  setPoseStatus("Body detection stopped", "loading");
}
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const STORE = "stitchhub_measurement_profiles_v1",
  HISTORY = "stitchhub_scan_history_v1";
const garmentFields = {
  Blouse: [
    "Bust",
    "Under bust",
    "Waist",
    "Shoulder",
    "Armhole",
    "Sleeve length",
    "Blouse length",
    "Front neck depth",
    "Back neck depth",
  ],
  Chudi: [
    "Bust",
    "Waist",
    "Hip",
    "Shoulder",
    "Armhole",
    "Sleeve length",
    "Kurti length",
    "Neck width",
    "Neck depth",
  ],
  Shirt: [
    "Chest",
    "Waist",
    "Shoulder",
    "Neck",
    "Armhole",
    "Sleeve length",
    "Shirt length",
  ],
  Pants: [
    "Waist",
    "Hip",
    "Thigh",
    "Knee",
    "Ankle",
    "Inseam",
    "Outseam",
    "Rise",
  ],
  General: [
    "Chest / Bust",
    "Waist",
    "Hip",
    "Shoulder",
    "Armhole",
    "Sleeve length",
    "Thigh",
    "Inseam",
  ],
};
let currentView = "dashboard",
  currentStep = 1,
  stream = null,
  frames = [],
  captureUnit = "in",
  pending = {};
let profiles = load(STORE, []),
  history = load(HISTORY, []);
function load(k, f) {
  try {
    return JSON.parse(localStorage.getItem(k)) || f;
  } catch {
    return f;
  }
}
function persist() {
  localStorage.setItem(STORE, JSON.stringify(profiles));
  localStorage.setItem(HISTORY, JSON.stringify(history));
  renderStats();
}
function toast(m) {
  let t = $("#toast");
  t.textContent = m;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}
function go(view) {
  stopCamera();
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === view));
  $$(".nav-item").forEach((n) =>
    n.classList.toggle("active", n.dataset.view === view),
  );
  currentView = view;
  $("#pageTitle").innerHTML =
    view === "dashboard"
      ? "Good day! <span>Let’s get your fit right.</span>"
      : view === "scan"
        ? "Smart measurement <span>studio</span>"
        : view === "profiles"
          ? "Your <span>measurement profiles</span>"
          : "Your <span>scan history</span>";
  if (view === "profiles") renderProfiles();
  if (view === "history") renderHistory();
  if (view === "dashboard") renderStats();
  $("#sidebar").classList.remove("open");
}
function renderStats() {
  $("#profileCount").textContent = profiles.length;
  $("#scanCount").textContent = history.length;
  $("#verifiedCount").textContent = profiles.reduce(
    (a, p) =>
      a +
      Object.values(p.measurements || {}).filter((v) => v !== null && v !== "")
        .length,
    0,
  );
}
function setStep(n) {
  currentStep = n;
  [1, 2, 3, 4].forEach((i) => {
    $("#wizard" + i).classList.toggle("active", i === n);
    let s = $(`.step[data-step="${i}"]`);
    s.classList.toggle("active", i === n);
    s.classList.toggle("done", i < n);
  });
  $("#stepChip").textContent = `STEP 0${n} / 04`;
  if (n === 3) buildFields();
  if (n === 4) buildReview();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function selectedMode() {
  return $('input[name="captureMode"]:checked').value;
}
function deviceReport() {
  let ua = navigator.userAgent;
  let name = /Android/i.test(ua)
    ? "Android phone"
    : /iPhone|iPad/i.test(ua)
      ? "Apple mobile device"
      : "Desktop / other browser";
  $("#deviceName").textContent = name;
  let bits = [];
  bits.push(
    navigator.mediaDevices?.getUserMedia
      ? "Camera API available"
      : "Camera API unavailable",
  );
  bits.push(
    "Motion sensors: " +
      ("DeviceMotionEvent" in window ? "detected" : "not detected"),
  );
  bits.push("Secure context: " + (window.isSecureContext ? "yes" : "no"));
  $("#deviceDetails").textContent = bits.join(" · ");
}

async function startCamera() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera API unavailable. Use HTTPS and allow camera access.",
      );
    }

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }

    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: currentFacingMode },
        width: { ideal: 720 },
        height: { ideal: 1280 },
      },
    });

    const camera = $("#camera");

    camera.srcObject = stream;
    camera.style.display = "block";

    await camera.play();

    // Show the actual camera preview.
    $("#cameraPlaceholder").style.display = "none";

    // Update camera status.
    $("#cameraStatus").textContent = "CAMERA ON";

    // Enable camera controls.
   $("#startCamera").disabled = true;
   $("#captureFrame").disabled = false;
   $("#stopCamera").disabled = false;
   $("#switchCamera").disabled = false;

    const switchButton = $("#switchCamera");
    if (switchButton) switchButton.disabled = false;

    // Restore pose overlay.
    const poseCanvas = $("#poseCanvas");
    if (poseCanvas) poseCanvas.style.display = "block";

    // Initialize existing MediaPipe model.
    await initializePoseDetection();

    // Start existing skeleton detection.
    runPoseDetection();
  } catch (error) {
    console.error("Camera startup error:", error);

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }

    alert("Camera error: " + error.message);
  }
}

async function switchCamera() {
  const button = $("#switchCamera");

  if (button) button.disabled = true;

  currentFacingMode =
    currentFacingMode === "environment" ? "user" : "environment";

  stopCamera();

  await startCamera();
}
function stopCamera() {
  stopPoseDetection();

  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }

  const video = $("#camera");

  if (video) {
    video.srcObject = null;
    video.style.display = "none";
  }

  $("#cameraPlaceholder").style.display = "grid";
  $("#cameraStatus").textContent = "CAMERA NOT STARTED";

  $("#startCamera").disabled = false;
  $("#captureFrame").disabled = true;
  $("#stopCamera").disabled = true;
}

function updateCapture() {
  let count = frames.length;
  $("#frameCount").textContent = `${count} / 8 VIEWS`;
  $("#capturePercent").textContent = Math.round((count / 8) * 100) + "%";
  $("#captureProgress").style.width = (count / 8) * 100 + "%";
  $("#captureProgressText").textContent =
    count === 8
      ? "All guided views captured"
      : "Capture " + (8 - count) + " more view" + (8 - count === 1 ? "" : "s");
  $$("#viewPoints span").forEach((el, i) => {
    el.classList.toggle("done", i < count);
    el.classList.toggle("current", i === count && count < 8);
  });
}
function captureFrame() {
  let v = $("#camera");
  if (!stream || !v.videoWidth) {
    toast("Start the camera and wait for the preview.");
    return;
  }
  if (frames.length >= 8) {
    toast("All eight demo views are captured.");
    return;
  }
  let c = $("#captureCanvas");
  c.width = Math.min(v.videoWidth, 900);
  c.height = Math.round((c.width * v.videoHeight) / v.videoWidth);
  c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
  c.toBlob(
    (blob) => {
      if (blob) {
        frames.push({ blob, at: Date.now() });
        updateCapture();
        toast(
          "View " + frames.length + " captured in temporary browser memory.",
        );
      }
    },
    "image/jpeg",
    0.82,
  );
}
function buildFields() {
  let g = $("#garmentType").value,
    unit = captureUnit;
  $("#measurementFields").innerHTML = garmentFields[g]
    .map(
      (name, i) =>
        `<div class="measure-field"><label for="m${i}">${name}</label><input id="m${i}" type="number" step="0.1" min="0" placeholder="0.0" data-name="${name}"><small>Enter tape reading in ${unit === "in" ? "inches" : "centimetres"}</small></div>`,
    )
    .join("");
  $$(".unit-switch button").forEach((b) =>
    b.classList.toggle("active", b.dataset.unit === captureUnit),
  );
}
function buildReview() {
  let fields = $$("#measurementFields input"),
    unit = captureUnit,
    items = [];
  fields.forEach((f) => {
    let val = f.value.trim();
    if (val) items.push({ name: f.dataset.name, value: Number(val), unit });
  });
  pending.measurements = Object.fromEntries(
    items.map((x) => [x.name, x.value]),
  );
  pending.unit = unit;
  pending.height = Number(
    $("#reviewHeight").value || $("#heightCm").value || 0,
  );
  let html = items
    .map(
      (x) =>
        `<div class="review-item"><span>${escapeHtml(x.name)} · ${x.unit}</span><b>${x.value} ${x.unit}</b></div>`,
    )
    .join("");
  if (pending.height)
    html += `<div class="review-item"><span>Height · cm</span><b>${pending.height} cm</b></div>`;
  $("#reviewSummary").innerHTML =
    html ||
    '<div class="empty-state">No readings entered yet. Go back and add tape measurements.</div>';
}
function escapeHtml(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function renderProfiles() {
  let root = $("#profilesList");
  if (!profiles.length) {
    root.innerHTML =
      '<div class="empty-state"><div style="font-size:30px">▤</div><b>No profiles saved yet</b><p>Create your first garment measurement profile.</p><button class="primary-btn" data-go="scan">Create profile</button></div>';
    return;
  }
  root.innerHTML = profiles
    .map(
      (p) =>
        `<article class="saved-card"><div><h3>${escapeHtml(p.name)} · ${escapeHtml(p.garment)}</h3><p>${Object.keys(p.measurements).length} readings · ${p.height ? `Height ${p.height} cm · ` : ""}${new Date(p.createdAt).toLocaleDateString()} · Tape-entered</p></div><button data-delete="${p.id}">Delete</button></article>`,
    )
    .join("");
}
function renderHistory() {
  let root = $("#historyList");
  if (!history.length) {
    root.innerHTML =
      '<div class="empty-state"><div style="font-size:30px">◷</div><b>No scan sessions yet</b><p>Your capture sessions will appear here.</p></div>';
    return;
  }
  root.innerHTML = history
    .map(
      (h) =>
        `<article class="saved-card"><div><h3>${escapeHtml(h.garment)} · ${escapeHtml(h.mode)} scan</h3><p>${h.frames} temporary frames captured · ${new Date(h.at).toLocaleString()}</p></div><span class="step-chip">CAPTURE SESSION</span></article>`,
    )
    .join("");
}
function resetWizard() {
  stopCamera();
  frames = [];
  updateCapture();
  $("#profileName").value = "My measurements";
  $("#heightCm").value = "";
  $("#reviewHeight").value = "";
  $("#consent").checked = false;
  $("#confirmMeasurements").checked = false;
  $("#garmentType").value = "Blouse";
  $("#unit").value = "in";
  captureUnit = "in";
  setStep(1);
}
$$(".nav-item").forEach((b) =>
  b.addEventListener("click", () => go(b.dataset.view)),
);
$$("[data-go]").forEach((b) =>
  b.addEventListener("click", () => {
    resetWizard();
    go(b.dataset.go);
  }),
);
$$(".garment").forEach((b) =>
  b.addEventListener("click", () => {
    resetWizard();
    $("#garmentType").value = b.dataset.garment;
    go("scan");
  }),
);
$("#mobileMenu").addEventListener("click", () =>
  $("#sidebar").classList.toggle("open"),
);
$("#helpBtn").addEventListener("click", () =>
  $("#helpModal").classList.add("open"),
);
$("#closeHelp").addEventListener("click", () =>
  $("#helpModal").classList.remove("open"),
);
$("#gotHelp").addEventListener("click", () =>
  $("#helpModal").classList.remove("open"),
);
$("#toCapture").addEventListener("click", () => {
  if (!$("#consent").checked) {
    toast("Please provide camera consent to continue.");
    return;
  }
  if (
    $("#heightCm").value &&
    (+$("#heightCm").value < 100 || +$("#heightCm").value > 230)
  ) {
    toast("Please enter a height between 100 and 230 cm.");
    return;
  }
  let mode = selectedMode();
  $("#captureTitle").textContent =
    mode === "tripod" ? "Tripod self-scan" : "Helper-assisted scan";
  $("#captureDescription").textContent =
    mode === "tripod"
      ? "Keep the phone steady at full-body distance. Rotate slowly through the guided views."
      : "Keep the customer still while the helper moves around them, capturing overlapping views.";
  setStep(2);
});
$("#startCamera").addEventListener("click", startCamera);
$("#stopCamera").addEventListener("click", () => {
  stopCamera();
  toast("Camera stopped.");
});
$("#captureFrame").addEventListener("click", captureFrame);
document
  .querySelector("#switchCamera")
  ?.addEventListener("click", switchCamera);
$("#toMeasurements").addEventListener("click", () => {
  if (frames.length) {
    history.unshift({
      id: crypto.randomUUID?.() || String(Date.now()),
      garment: $("#garmentType").value,
      mode: selectedMode(),
      frames: frames.length,
      at: Date.now(),
    });
    persist();
  } else
    toast("No camera views captured. You can still enter manual measurements.");
  stopCamera();
  $("#reviewHeight").value = $("#heightCm").value;
  setStep(3);
});
$$("[data-back]").forEach((b) =>
  b.addEventListener("click", () => setStep(+b.dataset.back)),
);
$$(".unit-switch button").forEach((b) =>
  b.addEventListener("click", () => {
    let old = captureUnit;
    captureUnit = b.dataset.unit;
    let inputs = $$("#measurementFields input");
    inputs.forEach((i) => {
      if (i.value) {
        let n = Number(i.value);
        i.value = (old === "in" ? n * 2.54 : n / 2.54).toFixed(1);
      }
    });
    $$(".unit-switch button").forEach((x) =>
      x.classList.toggle("active", x === b),
    );
    $$(".measure-field small").forEach(
      (s) =>
        (s.textContent =
          "Enter tape reading in " +
          (captureUnit === "in" ? "inches" : "centimetres")),
    );
  }),
);
$("#toReview").addEventListener("click", () => {
  let inputs = $$("#measurementFields input");
  let invalid = inputs.find(
    (i) => i.value && (+i.value <= 0 || !Number.isFinite(+i.value)),
  );
  if (invalid) {
    toast("Check the measurement value for " + invalid.dataset.name);
    return;
  }
  if (!inputs.some((i) => i.value.trim())) {
    toast("Enter at least one tape measurement.");
    return;
  }
  let h = +$("#reviewHeight").value;
  if (h && (h < 100 || h > 230)) {
    toast("Height must be between 100 and 230 cm.");
    return;
  }
  setStep(4);
});
$("#saveProfile").addEventListener("click", () => {
  if (!$("#confirmMeasurements").checked) {
    toast("Please confirm your tape readings before saving.");
    return;
  }
  let p = {
    id: crypto.randomUUID?.() || String(Date.now()),
    name: $("#profileName").value.trim() || "My measurements",
    garment: $("#garmentType").value,
    unit: captureUnit,
    height: Number($("#reviewHeight").value || 0) || null,
    measurements: pending.measurements || {},
    method: "manual_tape_assisted",
    scanMode: selectedMode(),
    framesCaptured: frames.length,
    createdAt: Date.now(),
    verifiedByCustomer: true,
  };
  profiles.unshift(p);
  persist();
  frames = [];
  toast("Measurement profile saved on this device.");
  go("profiles");
});
$("#profilesList").addEventListener("click", (e) => {
  let id = e.target.dataset.delete;
  if (id && confirm("Delete this local measurement profile?")) {
    profiles = profiles.filter((p) => p.id !== id);
    persist();
    renderProfiles();
    toast("Profile deleted.");
  }
});
$$('input[name="captureMode"]').forEach((r) =>
  r.addEventListener("change", () =>
    $$(".choice").forEach((c) =>
      c.classList.toggle("selected", c.querySelector("input").checked),
    ),
  ),
);
window.addEventListener("pagehide", () => {
  stopCamera();
  frames = [];
});
deviceReport();
renderStats();
updateCapture();
