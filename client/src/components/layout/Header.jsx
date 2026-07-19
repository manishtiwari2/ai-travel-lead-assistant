/**
 * App header. Static for now — just the product name and a short tagline.
 */
export default function Header() {
  return (
    <header className="border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
      <h1 className="text-xl font-semibold text-slate-900">
        AI Travel Lead Assistant
      </h1>
      <p className="text-sm text-slate-500">
        Chat with travellers, capture leads automatically.
      </p>
    </header>
  );
}
