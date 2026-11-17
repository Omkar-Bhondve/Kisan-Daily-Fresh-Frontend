import React from "react";
import "sonner/dist/styles.css";

const BARS = Array.from({ length: 12 });

/**
 * SonnerSpinner
 * Modern 12-segment rotating spinner styled directly from the Sonner design system.
 */
export const SonnerSpinner = ({ size = 24, className = "", color = "#046a38" }) => {
  return (
    <div
      className={`sonner-loading-wrapper ${className}`}
      data-visible="true"
      style={{
        "--size": `${size}px`,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
      }}
    >
      <div
        className="sonner-spinner"
        style={{
          position: "relative",
          width: size,
          height: size,
        }}
      >
        {BARS.map((_, i) => (
          <div
            key={i}
            className="sonner-loading-bar"
            style={color ? { background: color } : undefined}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * Loader
 * Central loader component powered by Sonner components loader design.
 * Drop-in replacement across the entire application for seamless, modern feedback.
 */
const Loader = ({
  label = "Loading fresh picks...",
  sublabel = "Please wait while we prepare the latest data.",
  fullScreen = false,
  compact = false,
  size = "md",
  className = "",
}) => {
  const pixelSize = size === "sm" ? 22 : size === "lg" ? 42 : 32;

  const content = (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "py-6" : "py-12"
      } ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center rounded-2xl bg-emerald-50/80 p-4.5 border border-emerald-100 shadow-xs">
        <SonnerSpinner size={pixelSize} color="#046a38" />
      </div>

      {label && (
        <p className="mt-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-gray-800">
          {label}
        </p>
      )}
      {sublabel && (
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-gray-500">
          {sublabel}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-gray-50/50 px-4">
        <div className="w-full max-w-sm rounded-3xl border border-gray-100 bg-white p-8 shadow-xl shadow-black/5">
          {content}
        </div>
      </div>
    );
  }

  return content;
};

export default Loader;
