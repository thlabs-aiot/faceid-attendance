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
    await Camera.requestPermissions({ permissions: ["camera"] });
  } catch {}
  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    await Geolocation.requestPermissions();
  } catch {}
}

// Trạng thái quyền hiện tại: { native, camera, location }
// camera/location ∈ 'granted' | 'denied' | 'prompt' | 'unknown'
export async function getPermissionStatus() {
  if (!Capacitor.isNativePlatform())
    return { native: false, camera: "granted", location: "granted" };
  const out = { native: true, camera: "unknown", location: "unknown" };
  try {
    const { Camera } = await import("@capacitor/camera");
    out.camera = (await Camera.checkPermissions()).camera;
  } catch {}
  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    out.location = (await Geolocation.checkPermissions()).location;
  } catch {}
  return out;
}

// Hiện hộp thoại xin quyền (native) — trả về trạng thái sau khi xin.
export async function requestAllPermissions() {
  if (!Capacitor.isNativePlatform())
    return { native: false, camera: "granted", location: "granted" };
  try {
    const { Camera } = await import("@capacitor/camera");
    await Camera.requestPermissions({ permissions: ["camera"] });
  } catch {}
  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    await Geolocation.requestPermissions();
  } catch {}
  return getPermissionStatus();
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
  } catch {
    return null;
  }
}
