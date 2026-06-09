// Hàm dùng chung cho toàn web app.
const API = "";  // cùng origin với server

const Auth = {
  get token() { return localStorage.getItem("token"); },
  set token(v) { v ? localStorage.setItem("token", v) : localStorage.removeItem("token"); },
  get user() { return localStorage.getItem("user"); },
  set user(v) { v ? localStorage.setItem("user", v) : localStorage.removeItem("user"); },
  logout() { this.token = null; this.user = null; location.href = "/"; },
  requireLogin() { if (!this.token) location.href = "/"; },
};

async function api(path, { method = "GET", body = null, auth = true } = {}) {
  const headers = {};
  if (auth && Auth.token) headers["Authorization"] = "Bearer " + Auth.token;
  const opts = { method, headers };
  if (body instanceof FormData) {
    opts.body = body;
  } else if (body) {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(API + path, opts);
  if (res.status === 401) { Auth.logout(); throw new Error("Phiên đăng nhập hết hạn"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Lỗi máy chủ");
  return data;
}

function toast(msg) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 2600);
}

// ---- Camera helpers ----
const Camera = {
  stream: null,
  async start(videoEl, facing = "user") {
    this.stop();
    // Camera chỉ chạy trong "secure context" (HTTPS hoặc localhost).
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Trình duyệt chặn camera vì trang không chạy HTTPS. " +
        "Hãy mở bằng địa chỉ https:// (xem hướng dẫn chạy server HTTPS)."
      );
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
    } catch (e) {
      if (e.name === "NotAllowedError")
        throw new Error("Bạn đã từ chối quyền camera. Vào cài đặt trình duyệt để cho phép.");
      if (e.name === "NotFoundError")
        throw new Error("Không tìm thấy camera trên thiết bị.");
      throw new Error("Không mở được camera: " + (e.message || e.name));
    }
    videoEl.srcObject = this.stream;
    await videoEl.play();
  },
  stop() {
    if (this.stream) { this.stream.getTracks().forEach(t => t.stop()); this.stream = null; }
  },
  // Chụp 1 khung hình từ video -> Blob JPEG
  capture(videoEl) {
    const c = document.createElement("canvas");
    c.width = videoEl.videoWidth; c.height = videoEl.videoHeight;
    c.getContext("2d").drawImage(videoEl, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(res, "image/jpeg", 0.9));
  },
};

// Lấy vị trí GPS (trả về {lat,lng} hoặc null)
function getGPS(timeout = 5000) {
  return new Promise(resolve => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout }
    );
  });
}
