import React from 'react';
import { FaApple, FaGooglePlay, FaMobileAlt, FaStar } from 'react-icons/fa';

const AppDownload = () => {
  return (
    <section className="bg-gradient-to-br from-gray-900 to-gray-800 py-16 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 className="mb-4 text-4xl font-bold">Download Our Mobile App</h2>
            <p className="mb-8 text-xl text-gray-300">Shop on the go! Get exclusive app-only deals and faster checkout experience.</p>
            <div className="mb-8 flex flex-col gap-4 sm:flex-row">
              <button className="flex items-center justify-center gap-3 rounded-xl bg-black px-6 py-4 text-white transition-all hover:bg-gray-900">
                <FaApple className="h-8 w-8" aria-hidden="true" />
                <div className="text-left">
                  <div className="text-xs">Download on the</div>
                  <div className="text-lg font-semibold">App Store</div>
                </div>
              </button>
              <button className="flex items-center justify-center gap-3 rounded-xl bg-black px-6 py-4 text-white transition-all hover:bg-gray-900">
                <FaGooglePlay className="h-8 w-8" aria-hidden="true" />
                <div className="text-left">
                  <div className="text-xs">GET IT ON</div>
                  <div className="text-lg font-semibold">Google Play</div>
                </div>
              </button>
            </div>
            <div className="flex items-center gap-8">
              <div>
                <div className="text-3xl font-bold">50K+</div>
                <div className="text-gray-400">Downloads</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-3xl font-bold">
                  4.8 <FaStar className="h-6 w-6 text-yellow-400" aria-hidden="true" />
                </div>
                <div className="text-gray-400">Rating</div>
              </div>
              <div>
                <div className="text-3xl font-bold">10K+</div>
                <div className="text-gray-400">Reviews</div>
              </div>
            </div>
          </div>
          <div className="flex justify-center">
            <div className="flex h-40 w-40 items-center justify-center rounded-[2rem] border border-white/10 bg-white/10 text-white shadow-2xl shadow-black/30">
              <FaMobileAlt className="h-20 w-20" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AppDownload;
