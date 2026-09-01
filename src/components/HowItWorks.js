import React from 'react';
import { FaArrowRight, FaCreditCard, FaSearch, FaShoppingCart, FaTruck } from 'react-icons/fa';

const HowItWorks = () => {
  const steps = [
    {
      step: '1',
      Icon: FaSearch,
      title: 'Browse Products',
      description: 'Explore our wide range of fresh organic produce',
    },
    {
      step: '2',
      Icon: FaShoppingCart,
      title: 'Add to Cart',
      description: 'Select your favorite items and add them to cart',
    },
    {
      step: '3',
      Icon: FaCreditCard,
      title: 'Secure Checkout',
      description: 'Complete your order with secure payment options',
    },
    {
      step: '4',
      Icon: FaTruck,
      title: 'Fast Delivery',
      description: 'Get fresh produce delivered to your doorstep',
    },
  ];

  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h2 className="mb-3 text-4xl font-bold text-gray-900">How It Works</h2>
          <p className="text-lg text-gray-600">Simple steps to get fresh produce at your doorstep</p>
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ step, Icon, title, description }, index) => (
            <div key={step} className="relative text-center">
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-primary-100 to-primary-200 text-primary-700 shadow-lg">
                <Icon className="h-8 w-8" aria-hidden="true" />
              </div>
              <div className="absolute left-1/2 top-10 hidden translate-x-12 lg:block">
                {index < steps.length - 1 && (
                  <FaArrowRight className="h-8 w-8 text-primary-300" aria-hidden="true" />
                )}
              </div>
              <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 text-lg font-bold text-white">
                {step}
              </div>
              <h3 className="mb-3 text-xl font-semibold text-gray-900">{title}</h3>
              <p className="text-base text-gray-600">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
