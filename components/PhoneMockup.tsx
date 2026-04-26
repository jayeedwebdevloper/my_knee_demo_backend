import React from 'react';
import { FiPlay, FiPause } from 'react-icons/fi';

interface PhoneMockupProps {
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  isPlaying?: boolean;
  onTogglePlay?: () => void;
}

export function PhoneMockup({ mediaUrl, mediaType = 'image', isPlaying = false, onTogglePlay }: PhoneMockupProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.play();
      } else {
        videoRef.current.pause();
      }
    }
  }, [isPlaying]);

  return (
    <div className="relative">
      {/* Phone Frame */}
      <div className="relative w-[270px] h-[520px] bg-[#0A1F44] rounded-[40px] p-3 shadow-2xl">
        {/* Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-7 bg-[#0A1F44] rounded-b-3xl z-10"></div>

        {/* Screen */}
        <div className="relative w-full h-full bg-white rounded-4xl overflow-hidden">
          {mediaUrl ? (
            <div className="w-full h-full relative">
              {mediaType === 'image' ? (
                <img src={mediaUrl} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <>
                  <video
                    ref={videoRef}
                    src={mediaUrl}
                    muted
                    loop
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={onTogglePlay}
                    className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition-colors group"
                  >
                    <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      {isPlaying ? (
                        <FiPause className="w-8 h-8 text-[#0A1F44]" />
                      ) : (
                        <FiPlay className="w-8 h-8 text-[#0A1F44] ml-1" />
                      )}
                    </div>
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#F1F5F9]">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-[#E2E8F0] flex items-center justify-center mx-auto mb-4">
                  <FiPlay className="w-8 h-8 text-[#64748B]" />
                </div>
                <p className="text-[#64748B]">No media uploaded</p>
              </div>
            </div>
          )}
        </div>

        {/* Home Indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/20 rounded-full"></div>
      </div>
    </div>
  );
}
