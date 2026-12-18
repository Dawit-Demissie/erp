'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Next.js Client Runtime Error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDFBF7] text-[#183B36] p-6 text-center">
      <h1 className="text-6xl font-serif font-bold text-[#A05C3B] mb-4">500</h1>
      <h2 className="text-2xl font-serif font-bold mb-2">Something went wrong / ስህተት ተከስቷል</h2>
      <p className="text-[#6B5E55] mb-4">An unexpected error occurred. Please try again.</p>

      {error?.message && (
        <div className="max-w-2xl w-full bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-left font-mono text-xs mb-6 overflow-auto shadow-xs">
          <p className="font-bold text-rose-900 mb-1">Error Details:</p>
          <p className="break-all">{error.message}</p>
          {error.digest && (
            <p className="text-[10px] text-rose-500 mt-1">Digest: {error.digest}</p>
          )}
        </div>
      )}

      <button
        onClick={() => {
          if (typeof window !== 'undefined') {
            window.location.reload();
          } else {
            reset();
          }
        }}
        className="px-6 py-3 rounded-full bg-[#183B36] text-white font-bold text-xs hover:bg-[#122B28] transition cursor-pointer shadow-md"
      >
        Try Again / እንደገና ሞክር
      </button>
    </div>
  );
}
