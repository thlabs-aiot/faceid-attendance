// Lớp giao tiếp với backend FastAPI (nhận diện khuôn mặt thật).
const LS = { url: "backendUrl", token: "token", user: "user" };

// Mặc định: server chạy local trên máy tính (đổi trong màn hình Cài đặt).
const DEFAULT_URL = "http://192.168.1.68:8000";

export const getBackendUrl = () =>
  (localStorage.getItem(LS.url) || DEFAULT_URL).replace(/\/+$/, "");
export const setBackendUrl = (v) => localStorage.setItem(LS.url, v.trim());
export const getToken = () => localStorage.getItem(LS.token) || "";
export const getUser = () => localStorage.getItem(LS.user) || "";
export const isLoggedIn = () => !!getToken();

export function logout() {
  localStorage.removeItem(LS.token);
  localStorage.removeItem(LS.user);
}

async function req(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (auth && getToken()) headers["Authorization"] = "Bearer " + getToken();
  const opts = { method, headers };
  if (body instanceof FormData) opts.body = body;
  else if (body) {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(getBackendUrl() + path, opts);
  } catch (e) {
    throw new Error("Không kết nối được server. Kiểm tra địa chỉ server & cùng wifi.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    logout();
    throw new Error(data.detail || "Phiên đăng nhập hết hạn. Đăng nhập lại.");
  }
  if (!res.ok) throw new Error(data.detail || "Lỗi máy chủ (" + res.status + ")");
  return data;
}

export async function login(username, password) {
  const r = await req("/api/auth/login", {
    method: "POST", auth: false, body: { username, password },
  });
  localStorage.setItem(LS.token, r.token);
  localStorage.setItem(LS.user, r.username);
  return r;
}

export async function ping() {
  return req("/api/health", { auth: false });
}

export async function recognize(blob, { location = "", gps = null } = {}) {
  const fd = new FormData();
  fd.append("image", blob, "att.jpg");
  fd.append("location", location);
  fd.append("source", "android");
  if (gps) {
    fd.append("gps_lat", gps.lat);
    fd.append("gps_lng", gps.lng);
  }
  return req("/api/attendance/recognize", { method: "POST", body: fd });
}

export async function fetchLogs(limit = 50) {
  return req(`/api/attendance/logs?limit=${limit}`);
}
