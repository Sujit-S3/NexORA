import React from 'react';
import { motion } from 'framer-motion';

const PrivacyPolicy = () => {
  return (
    <div className="container-app min-h-screen bg-[#FCF3E6] pb-28 pt-28 dark:bg-[#17100D] lg:pb-20">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-4xl rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-10 md:p-14"
      >
        <h1 className="font-playfair mb-10 text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] md:text-5xl">Privacy Policy</h1>
        
        <div className="space-y-9 text-[#5C5B5A] dark:text-[#D8C7B4]">
          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">1. Data Storage & Protection</h2>
            <p className="leading-relaxed">
              At NexORA, we prioritize the security of your personal and payment information. We utilize industry-standard encryption for all data storage. Your payment information is tokenized and never stored directly on our servers.
            </p>
          </section>

          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">2. User Accounts</h2>
            <p className="leading-relaxed">
              When you create an account, we store your name, email, and order history to provide a personalized luxury experience. You have the right to request the deletion of your account and associated data at any time.
            </p>
          </section>

          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">3. AI Concierge Usage</h2>
            <p className="leading-relaxed">
              Conversations with the NexORA AI Concierge are stored to improve recommendations and provide continuity across sessions. These interactions are anonymized and processed securely. We do not sell your conversation data to third parties.
            </p>
          </section>

          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">4. Analytics & Tracking</h2>
            <p className="leading-relaxed">
              We utilize analytics services (such as Google Analytics and Microsoft Clarity) to understand how visitors interact with our platform. This helps us optimize performance and improve user experience. All tracking data is anonymized.
            </p>
          </section>

          <section>
            <h2 className="font-playfair mb-3 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">5. Cookies</h2>
            <p className="leading-relaxed">
              NexORA uses essential cookies to maintain your session, secure your account, and remember your cart. We also use functional cookies to remember your preferences (e.g., dark mode) and analytical cookies to improve our services.
            </p>
          </section>
        </div>
      </motion.div>
    </div>
  );
};

export default PrivacyPolicy;
