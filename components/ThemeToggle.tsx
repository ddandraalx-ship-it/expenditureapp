"use client";

export default function ThemeToggle() {
  function toggle() {
    const el = document.documentElement;
    const next = el.dataset.theme === "dark" ? "light" : "dark";
    el.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Ganti tema"
      className="min-h-11 rounded-xl border border-line px-3 py-2 text-sm font-semibold"
    >
      <span className="sm:hidden">Tema</span>
      <span className="hidden sm:inline">Ganti tema</span>
    </button>
  );
}
