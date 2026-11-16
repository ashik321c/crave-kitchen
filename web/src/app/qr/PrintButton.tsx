'use client';
export default function PrintButton() {
  return <button onClick={() => window.print()} className="rounded-lg bg-brand px-4 py-2 font-semibold text-white">Print QR cards</button>;
}
