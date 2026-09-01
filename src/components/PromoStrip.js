import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaAppleAlt,
  FaArrowRight,
  FaCarrot,
  FaCheese,
  FaEgg,
  FaLeaf,
  FaPepperHot,
  FaSeedling,
  FaShoppingBasket,
  FaTint,
} from 'react-icons/fa';

const SLIDES = [
  { label: 'Fresh Arrivals', sub: 'Straight from the farm', bg: 'from-emerald-500 to-teal-600', Icon: FaLeaf, cta: 'Shop Now' },
  { label: 'Organic Range', sub: 'Certified chemical-free', bg: 'from-lime-500 to-green-600', Icon: FaSeedling, cta: 'Explore' },
  { label: 'Daily Essentials', sub: 'Best prices, every day', bg: 'from-amber-500 to-orange-600', Icon: FaShoppingBasket, cta: 'Order Now' },
  { label: 'Seasonal Specials', sub: 'Limited time offers', bg: 'from-rose-500 to-pink-600', Icon: FaAppleAlt, cta: 'Grab Now' },
];

const PROMOS = [
  { Icon: FaCheese, title: 'Dairy & Eggs', discount: 'Up to 20% off', color: 'bg-sky-50 border-sky-100', iconBg: 'bg-sky-100', text: 'text-sky-700', path: '/products/all' },
  { Icon: FaCarrot, title: 'Vegetables', discount: 'From Rs 29/kg', color: 'bg-green-50 border-green-100', iconBg: 'bg-green-100', text: 'text-green-700', path: '/products/all' },
  { Icon: FaAppleAlt, title: 'Fresh Fruits', discount: 'Buy 2 Get 1', color: 'bg-rose-50 border-rose-100', iconBg: 'bg-rose-100', text: 'text-rose-700', path: '/products/all' },
  { Icon: FaSeedling, title: 'Grains & Pulses', discount: 'Bulk discounts', color: 'bg-amber-50 border-amber-100', iconBg: 'bg-amber-100', text: 'text-amber-700', path: '/products/all' },
  { Icon: FaLeaf, title: 'Herbs & Spices', discount: 'Flat 15% off', color: 'bg-teal-50 border-teal-100', iconBg: 'bg-teal-100', text: 'text-teal-700', path: '/products/all' },
  { Icon: FaPepperHot, title: 'Pickles & More', discount: 'Artisan specials', color: 'bg-violet-50 border-violet-100', iconBg: 'bg-violet-100', text: 'text-violet-700', path: '/products/all' },
  { Icon: FaTint, title: 'Honey & Jams', discount: 'Pure & natural', color: 'bg-yellow-50 border-yellow-100', iconBg: 'bg-yellow-100', text: 'text-yellow-700', path: '/products/all' },
  { Icon: FaEgg, title: 'Eggs', discount: 'Fresh daily', color: 'bg-orange-50 border-orange-100', iconBg: 'bg-orange-100', text: 'text-orange-700', path: '/products/all' },
];

const PromoStrip = () => {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const navigate = useNavigate();
  const slideCount = SLIDES.length;

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => setActive((current) => (current + 1) % slideCount), 3500);
    return () => clearInterval(timer);
  }, [paused, slideCount]);

  const prev = useCallback(() => setActive((current) => (current - 1 + slideCount) % slideCount), [slideCount]);
  const next = useCallback(() => setActive((current) => (current + 1) % slideCount), [slideCount]);

  return (
    <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch lg:gap-4">
        <div
          className="relative w-full overflow-hidden rounded-2xl shadow-md lg:w-[260px] lg:flex-none"
          style={{ minHeight: 150 }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div
            className="flex h-full transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${active * 100}%)`, height: '100%' }}
          >
            {SLIDES.map(({ label, sub, bg, Icon, cta }) => (
              <div
                key={label}
                className={`relative flex min-h-[150px] w-full flex-shrink-0 cursor-pointer select-none flex-col justify-end bg-gradient-to-br ${bg} p-5`}
                style={{ minWidth: '100%' }}
                onClick={() => navigate('/products/all')}
              >
                <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10" />
                <div className="pointer-events-none absolute -bottom-4 -left-4 h-20 w-20 rounded-full bg-white/10" />

                <Icon className="mb-2 h-9 w-9 text-white drop-shadow" aria-hidden="true" />
                <p className="text-[10px] font-semibold uppercase tracking-widest text-white/75">{sub}</p>
                <h3 className="text-base font-black leading-tight text-white">{label}</h3>
                <span className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                  {cta}
                  <FaArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={(e) => { e.stopPropagation(); prev(); }}
            className="absolute left-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/40"
            aria-label="Previous slide"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); next(); }}
            className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/40"
            aria-label="Next slide"
          >
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {SLIDES.map((slide, index) => (
              <button
                key={slide.label}
                onClick={(e) => { e.stopPropagation(); setActive(index); }}
                className={`h-1.5 rounded-full transition-all duration-300 ${index === active ? 'w-5 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'}`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="grid flex-1 grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-8 lg:gap-2">
          {PROMOS.map(({ Icon, title, discount, color, iconBg, text, path }) => (
            <button
              key={title}
              onClick={() => navigate(path)}
              className={`group flex flex-col items-center justify-center gap-2 rounded-2xl border ${color} p-3 text-center shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none`}
            >
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconBg} ${text} transition-transform duration-200 group-hover:scale-110`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className={`text-xs font-bold leading-tight ${text}`}>{title}</p>
                <p className="mt-0.5 text-[10px] font-medium text-gray-500">{discount}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PromoStrip;
