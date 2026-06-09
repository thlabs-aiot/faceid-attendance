// Chụp ảnh: dùng camera native trên Android (Capacitor), fallback file input trên web.
import { Capacitor } from "@capacitor/core";

async function dataUrlToBlob(dataUrl) {
  const r = await fetch(dataUrl);
  return r.blob();
}

// Trả về Blob ảnh JPEG, hoặc null nếu người dùng huỷ.
export async function capturePhoto() {
  if (Capacitor.isNativePlatform()) {
    const { Camera, CameraResultType, CameraSource } = await import("@capacitor/camera");
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        direction: "FRONT",
        allowEditing: false,
        saveToGallery: false,
      });
      return await dataUrlToBlob(photo.dataUrl);
    } catch (e) {
      if (String(e?.message || e).toLowerCase().includes("cancel")) return null;
      throw new Error("Không mở được camera: " + (e?.message || e));
    }
  }

  // Web fallback: input file (mở camera trên mobile, chọn ảnh trên desktop)
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.capture = "user";
    input.onchange = () => resolve(input.files?.[0] || null);
    input.click();
  });
}

export const isNative = () => Capacitor.isNativePlatform();

// Xin quyền camera + vị trí trên Android (gọi trước khi mở camera live).
export async function ensurePermissions() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { Camera } = await import("@capacitor/camera");
    const camResult = await Camera.requestPermissions({ permissions: ["camera"] });
    console.log("[Permissions] ensurePermissions camera:", camResult.camera);
  } catch (e) {
    console.error("[Permissions] ensurePermissions camera failed:", e);
  }
  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    const geoResult = await Geolocation.requestPermissions();
    console.log("[Permissions] ensurePermissions location:", geoResult.location);
  } catch (e) {
    console.error("[Permissions] ensurePermissions geolocation failed:", e);
  }
}

// Trạng thái quyền hiện tại: { native, camera, location }
// camera/location ∈ 'granted' | 'denied' | 'prompt' | 'unknown'
export async function getPermissionStatus() {
  if (!Capacitor.isNativePlatform())
    return { native: false, camera: "granted", location: "granted" };
  const out = { native: true, camera: "unknown", location: "unknown" };
  try {
    const { Camera } = await import("@capacitor/camera");
    const camStatus = await Camera.checkPermissions();
    out.camera = camStatus.camera;
    console.log("[Permissions] checkPermissions camera:", camStatus.camera);
  } catch (e) {
    console.error("[Permissions] checkPermissions camera failed:", e);
  }
  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    const geoStatus = await Geolocation.checkPermissions();
    out.location = geoStatus.location;
    console.log("[Permissions] checkPermissions location:", geoStatus.location);
  } catch (e) {
    console.error("[Permissions] checkPermissions geolocation failed:", e);
  }
  return out;
}

// Hiện hộp thoại xin quyền (native) — trả về trạng thái sau khi xin.
export async function requestAllPermissions() {
  if (!Capacitor.isNativePlatform())
    return { native: false, camera: "granted", location: "granted" };

  const result = { native: true, camera: "unknown", location: "unknown" };

  try {
    const { Camera } = await import("@capacitor/camera");
    const camResult = await Camera.requestPermissions({ permissions: ["camera"] });
    result.camera = camResult.camera;
    console.log("[Permissions] requestPermissions camera:", camResult.camera);
  } catch (e) {
    console.error("[Permissions] requestPermissions camera failed:", e);
  }

  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    const geoResult = await Geolocation.requestPermissions();
    result.location = geoResult.location;
    console.log("[Permissions] requestPermissions location:", geoResult.location);
  } catch (e) {
    console.error("[Permissions] requestPermissions geolocation failed:", e);
  }

  console.log("[Permissions] Final status after request:", result);
  return result;
}

// Mở cài đặt ứng dụng Android (khi quyền bị từ chối vĩnh viễn).
// Hiện tại chỉ log — hướng dẫn user mở Settings thủ công qua PermissionsGate UI.
export async function openAppSettings() {
  if (!Capacitor.isNativePlatform()) return false;
  console.log("[Permissions] User needs to open device Settings > Apps > FaceID Attendance > Permissions manually.");
  return false;
}

// Lấy GPS (best-effort), trả về {lat,lng} hoặc null.
export async function getGps() {
  try {
    if (Capacitor.isNativePlatform()) {
      const { Geolocation } = await import("@capacitor/geolocation");
      const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 5000 });
      return { lat: p.coords.latitude, lng: p.coords.longitude };
    }
    return await new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    });
  } catch (e) {
    console.warn("[GPS] Failed to get position:", e);
    return null;
  }
}

// Lấy địa chỉ từ GPS (Reverse Geocoding) bằng OpenStreetMap Nominatim
export async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`, {
      headers: { "Accept-Language": "vi-VN,vi;q=0.9" }
    });
    const data = await res.json();
    if (data && data.address) {
      const a = data.address;
      const parts = [];
      if (a.suburb || a.village || a.quarter) parts.push(a.suburb || a.village || a.quarter);
      if (a.city_district || a.county || a.town || a.district) parts.push(a.city_district || a.county || a.town || a.district);
      if (a.city || a.state || a.province) parts.push(a.city || a.state || a.province);
      if (parts.length > 0) return parts.join(", ");
      return data.display_name;
    }
    return null;
  } catch (e) {
    console.warn("[GPS] Reverse geocode failed:", e);
    return null;
  }
}

