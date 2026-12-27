import React from 'react';
import { motion } from 'framer-motion';

const TermsOfService = () => {
  return (
    <div className="container-app min-h-screen bg-[#FCF3E6] pb-28 pt-28 dark:bg-[#17100D] lg:pb-20">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-4xl rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-10 md:p-14"
      >
        <h1 className="font-playfair mb-10 text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] md:text-5xl">Terms of Service</h1>
        
        <div className="space-y-9 text-[#5C5B5A] dark:text-[#D8C7B4]">
          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">1. Accounts & Registration</h2>
            <p className="leading-relaxed">
              You must provide accurate and complete information when creating a NexORA account. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.
            </p>
          </section>

          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">2. Purchases & Transactions</h2>
            <p className="leading-relaxed">
              All luxury items listed on NexORA are subject to availability. We reserve the right to limit the quantity of items purchased per person or per order. Prices are subject to change without notice. All transactions are securely processed.
            </p>
          </section>

          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">3. Refunds & Returns</h2>
            <p className="leading-relaxed">
              NexORA offers a 14-day return policy for eligible items, provided they are in pristine, unworn condition with all original tags, authenticity cards, and packaging intact. Bespoke or customized items are non-refundable.
            </p>
          </section>

          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">4. Acceptable Use</h2>
            <p className="leading-relaxed">
              You agree not to use the platform for any unlawful purpose, or to solicit others to perform or participate in any unlawful acts. You may not attempt to circumvent the security features of the platform or the AI Concierge system.
            </p>
          </section>

          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">5. AI Features Disclaimer</h2>
            <p className="leading-relaxed">
              The NexORA AI Concierge is an automated system designed to assist with product discovery. While we strive for accuracy, the AI may occasionally provide inaccurate or incomplete information. NexORA is not liable for purchase decisions made solely based on AI recommendations. Always verify product details before checkout.
            </p>
          </section>
        </div>
      </motion.div>
    </div>
  );
};

export default TermsOfService;
