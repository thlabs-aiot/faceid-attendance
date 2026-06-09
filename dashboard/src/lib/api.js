// Lớp giao tiếp với backend FastAPI (nhận diện khuôn mặt thật).
const LS = { url: "backendUrl", token: "token", user: "user", role: "role" };

// Mặc định: server chạy local trên máy tính (đổi trong màn hình Cài đặt).
const DEFAULT_URL = "http://192.168.1.68:8000";

export const getBackendUrl = () =>
  (localStorage.getItem(LS.url) || DEFAULT_URL).replace(/\/+$/, "");
export const setBackendUrl = (v) => localStorage.setItem(LS.url, v.trim());
export const getToken = () => localStorage.getItem(LS.token) || "";
export const getUser = () => localStorage.getItem(LS.user) || "";
export const getRole = () => localStorage.getItem(LS.role) || "employee";
export const isLoggedIn = () => !!getToken();

export function logout() {
  localStorage.removeItem(LS.token);
  localStorage.removeItem(LS.user);
  localStorage.removeItem(LS.role);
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
  localStorage.setItem(LS.role, r.role || "employee");
  return r;
}

export async function fetchStats() {
  return req("/api/dashboard/stats");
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

// Đăng ký khuôn mặt người mới (dành cho admin).
export async function enroll(info, captures) {
  const fd = new FormData();
  fd.append("employee_code", info.employee_code);
  fd.append("full_name", info.full_name);
  fd.append("department", info.department || "");
  fd.append("job_title", info.job_title || "");
  fd.append("angles", JSON.stringify(captures.map((c) => c.label)));
  captures.forEach((c, i) => fd.append("images", c.blob, `face_${i}.jpg`));
  return req("/api/enroll", { method: "POST", body: fd });
}

// Đăng ký tài khoản nhân viên (Self-Registration)
export async function register(info, captures) {
  const fd = new FormData();
  fd.append("username", info.username);
  fd.append("password", info.password);
  fd.append("employee_code", info.employee_code);
  fd.append("full_name", info.full_name);
  fd.append("department", info.department || "");
  fd.append("angles", JSON.stringify(captures.map((c) => c.label)));
  captures.forEach((c, i) => fd.append("images", c.blob, `face_${i}.jpg`));
  return req("/api/auth/register", { method: "POST", body: fd, auth: false });
}
