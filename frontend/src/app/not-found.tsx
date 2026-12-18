import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFBF7] text-[#183B36] p-6 text-center">
      <h1 className="text-6xl font-serif font-bold text-[#A05C3B] mb-4">404</h1>
      <h2 className="text-2xl font-serif font-bold mb-2">Page Not Found / ገጹ አልተገኘም</h2>
      <p className="text-[#6B5E55] mb-6">The page you are looking for does not exist or has been moved.</p>
      <Link
        href="/"
        className="px-6 py-3 rounded-full bg-[#183B36] text-white font-bold text-xs hover:bg-[#122B28] transition"
      >
        Return to Home / ወደ ዋና ገጽ ይመለሱ
      </Link>
    </div>
  );
}
