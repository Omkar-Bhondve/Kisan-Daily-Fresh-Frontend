import React, { useState } from 'react';
import { FaEnvelope } from 'react-icons/fa';

const Newsletter = () => {
  const [email, setEmail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    alert('Thank you for subscribing!');
    setEmail('');
  };

  return (
    <section className="py-16 bg-gradient-to-r from-primary-600 to-primary-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 text-white">
            <FaEnvelope className="h-10 w-10" aria-hidden="true" />
          </div>
          <h2 className="text-4xl font-bold text-white mb-4">Subscribe to Our Newsletter</h2>
          <p className="text-xl text-primary-100 mb-8">Get exclusive deals, fresh produce updates, and healthy recipes delivered to your inbox</p>
          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto flex gap-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              required
              className="flex-1 px-6 py-4 text-lg rounded-xl border-2 border-primary-400 focus:ring-2 focus:ring-white focus:border-white"
            />
            <button
              type="submit"
              className="bg-white text-primary-600 px-8 py-4 text-lg font-semibold rounded-xl hover:bg-gray-100 transition-all shadow-lg"
            >
              Subscribe
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

export default Newsletter;
