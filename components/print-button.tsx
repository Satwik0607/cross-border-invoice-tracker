"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="cursor-pointer rounded-full bg-[#0A0A0A] px-5 py-2 text-xs font-medium text-white transition-all duration-150 hover:bg-neutral-800 active:scale-[0.98]"
    >
      Download PDF
    </button>
  );
}
