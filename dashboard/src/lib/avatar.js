// Tạo avatar SVG (chữ cái đầu) dạng data-URI — không cần tải ảnh từ internet.
const PALETTE = [
  ["#0057FF", "#00F0FF"],
  ["#7C3AED", "#22D3EE"],
  ["#0EA5E9", "#14B8A6"],
  ["#F43F5E", "#FB7185"],
  ["#F59E0B", "#FCD34D"],
  ["#10B981", "#6EE7B7"],
];

export function initials(name = "") {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function avatarDataUri(name = "?") {
  const idx =
    [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length;
  const [c1, c2] = PALETTE[idx];
  const txt = initials(name);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'>
    <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stop-color='${c1}'/><stop offset='1' stop-color='${c2}'/>
    </linearGradient></defs>
    <rect width='96' height='96' rx='20' fill='url(#g)'/>
    <text x='50%' y='53%' dy='.35em' text-anchor='middle'
      font-family='Segoe UI, sans-serif' font-size='38' font-weight='700'
      fill='white'>${txt}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
