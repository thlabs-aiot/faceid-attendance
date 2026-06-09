import { getNavItems } from "./Sidebar";

// Thanh tab dưới đáy cho điện thoại & máy tính bảng (ẩn trên desktop).
export default function BottomTabs({ active, onSelect }) {
  const items = getNavItems().slice(0, 5);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-gray-800 bg-[#0B0F19]/90 px-1 py-1.5 backdrop-blur-xl lg:hidden">
      {items.map(({ key, label, icon: Icon }) => {
        const on = active === key;
        return (
          <button
            key={key}
            onClick={() => onSelect(key)}
            className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium transition
              ${on ? "text-[#00F0FF]" : "text-gray-500"}`}
          >
            <Icon className={`h-5 w-5 ${on ? "drop-shadow-[0_0_6px_rgba(0,240,255,0.8)]" : ""}`} />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
