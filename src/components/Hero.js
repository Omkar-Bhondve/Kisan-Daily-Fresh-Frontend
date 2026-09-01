import React from 'react';
import { FaLeaf } from 'react-icons/fa';

const Hero = () => {
  return (
    <section className="bg-gradient-to-r from-primary-50 to-primary-100 py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div>
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
              Fresh From
              <span className="text-primary-600"> Farm to Table</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              Connect directly with local farmers and get the freshest organic produce 
              delivered to your doorstep. Supporting sustainable agriculture, one order at a time.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button className="btn-primary text-lg px-8 py-3">
                Shop Now
              </button>
              <button className="btn-secondary text-lg px-8 py-3">
                Learn More
              </button>
            </div>
          </div>

          {/* Image Placeholder */}
          <div className="relative">
            <div className="bg-primary-200 rounded-2xl h-96 flex items-center justify-center">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/60 text-primary-700">
                  <FaLeaf className="h-10 w-10" aria-hidden="true" />
                </div>
                <p className="text-primary-700 font-medium">Fresh Vegetables</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
