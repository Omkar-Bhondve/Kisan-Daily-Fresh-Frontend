import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useStore from "../store/useStore";

const GRADIENTS = [
  "from-[#1a6b3c] via-[#2E7B52] to-[#1F5A3A]",
  "from-[#b45309] via-[#d97706] to-[#92400e]",
];

/* ── Skeleton ── */
const BannerSkeleton = () => (
  <section className="mx-auto w-full max-w-[1220px] px-2 sm:px-3 py-2">
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="h-[140px] animate-pulse rounded-[20px] bg-gray-200 sm:h-[130px] md:h-[150px] lg:h-[170px]" />
      <div className="h-[140px] animate-pulse rounded-[20px] bg-gray-200 sm:h-[130px] md:h-[150px] lg:h-[170px]" />
    </div>
  </section>
);

const BannerCarousel = () => {
  const { banners, banners_loading, fetchBanners } = useStore();
  const navigate = useNavigate();
  const [imgErr, setImgErr] = useState({});

  useEffect(() => {
    fetchBanners();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (banners_loading && banners.length === 0) return <BannerSkeleton />;
  if (!banners.length) return null;

  // Only show the first 2 banners
  const visibleBanners = banners.slice(0, 2);

  const handleBannerClick = (banner) => {
    if (banner.url) navigate(banner.url);
  };

  return (
    <section className="mx-auto w-full max-w-[1220px] px-2 sm:px-3 py-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {visibleBanners.map((banner, index) => {
          const gradient = banner.bg ?? GRADIENTS[index % GRADIENTS.length];
          const hasImage = banner.image && !imgErr[index];
          const isClickable = Boolean(banner.url);

          return (
            <div
              key={banner.id ?? index}
              role={isClickable ? "button" : undefined}
              tabIndex={isClickable ? 0 : -1}
              onClick={() => handleBannerClick(banner)}
              onKeyDown={(e) => {
                if (isClickable && (e.key === "Enter" || e.key === " ")) {
                  handleBannerClick(banner);
                }
              }}
              className={`relative h-[140px] overflow-hidden rounded-[20px] shadow-md transition-transform duration-200 hover:scale-[1.02] hover:shadow-lg sm:h-[130px] md:h-[150px] lg:h-[170px] ${isClickable ? "cursor-pointer" : "cursor-default"}`}
            >
              {/* Background */}
              {hasImage ? (
                <>
                  <img
                    src={banner.image}
                    alt={banner.title || `Banner ${index + 1}`}
                    className="absolute inset-0 h-full w-full object-cover"
                    onError={() =>
                      setImgErr((prev) => ({ ...prev, [index]: true }))
                    }
                  />
                  {/* Subtle overlay for text readability */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                </>
              ) : (
                <>
                  <div className={`absolute inset-0 ${gradient}`} />
                  {/* Decorative blobs */}
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      background:
                        "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.2) 0%, transparent 50%), radial-gradient(circle at 80% 30%, rgba(255,255,255,0.1) 0%, transparent 40%)",
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 10px)",
                    }}
                  />
                </>
              )}

              {/* Text content if available */}
              {(banner.title || banner.subtitle) && (
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  {banner.title && (
                    <p className="line-clamp-1 text-sm font-extrabold leading-snug text-white drop-shadow">
                      {banner.title}
                    </p>
                  )}
                  {banner.subtitle && (
                    <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-white/80 drop-shadow">
                      {banner.subtitle}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default BannerCarousel;
