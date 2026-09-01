import React from 'react';
import { FaLeaf, FaRupeeSign, FaSeedling, FaTruck } from 'react-icons/fa';

const Features = () => {
  const features = [
    {
      Icon: FaTruck,
      title: 'Fast Delivery',
      description: 'Fresh produce delivered within 24 hours of harvest',
    },
    {
      Icon: FaLeaf,
      title: 'Organic Certified',
      description: '100% organic and pesticide-free vegetables and fruits',
    },
    {
      Icon: FaSeedling,
      title: 'Direct from Farmers',
      description: 'Supporting local farmers with fair trade practices',
    },
    {
      Icon: FaRupeeSign,
      title: 'Best Prices',
      description: 'Competitive prices with no middleman markup',
    },
  ];

  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 text-center">
          <h2 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl">
            Why Choose KisanFresh?
          </h2>
          <p className="mx-auto max-w-3xl text-xl text-gray-600">
            We're committed to bringing you the freshest produce while supporting local farmers and sustainable agriculture.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {features.map(({ Icon, title, description }) => (
            <div key={title} className="rounded-xl p-6 text-center transition-shadow duration-300 hover:shadow-lg">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
                <Icon className="h-8 w-8" aria-hidden="true" />
              </div>
              <h3 className="mb-3 text-xl font-semibold text-gray-900">{title}</h3>
              <p className="text-gray-600">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
