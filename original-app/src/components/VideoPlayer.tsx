import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';

interface VideoPlayerProps {
  videoId: string;
  title: string;
  autoPlay?: boolean;
}

export function VideoPlayer({ videoId, title, autoPlay = false }: VideoPlayerProps) {
  const [loaded, setLoaded] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="relative w-full h-full bg-gray-900 overflow-hidden group">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-30">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
        </div>
      )}
      <iframe
        width="100%"
        height="100%"
        src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1&autoplay=${autoPlay ? 1 : 0}&mute=${autoPlay ? 1 : 0}&controls=1&modestbranding=1&rel=0&playsinline=1&origin=${origin}`}
        title={title}
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className={`w-full h-full transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}
