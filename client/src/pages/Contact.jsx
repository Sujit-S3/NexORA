import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, MessageSquare, Phone, CheckCircle2 } from 'lucide-react';
import { contactService } from '@services/contactService';

const INITIAL_FORM = { name: '', email: '', subject: '', message: '' };

const Contact = () => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleChange = (e) => {
    const { id, value } = e.target;
    const field = id.replace('contact-', '');
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await contactService.submit(form);
      setSent(true);
      setForm(INITIAL_FORM);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-app min-h-screen bg-[#FCF3E6] pb-28 pt-28 dark:bg-[#17100D] lg:pb-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-5xl"
      >
        <div className="mb-12 text-center lg:text-left">
          <h1 className="font-playfair mb-4 text-4xl font-medium text-[#0E0605] dark:text-[#FCF3E6] md:text-6xl">Contact NexORA</h1>
          <p className="text-[#5C5B5A] dark:text-[#D8C7B4]">Our concierge team is available to assist you with any inquiries.</p>
        </div>

        <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          <div className="tile-sand rounded-[28px] border border-[#AC8870]/20 p-8 text-center dark:bg-[#211713]">
            <Mail className="mx-auto mb-4 h-8 w-8 text-[#500908] dark:text-[#DDBFA5]" />
            <h3 className="font-playfair mb-2 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Email Support</h3>
            <p className="mb-4 text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">For general inquiries and support.</p>
            <a href="mailto:support@nexora.app" className="inline-flex min-h-[44px] items-center break-all font-semibold text-[#500908] underline-offset-4 hover:underline dark:text-[#DDBFA5]">support@nexora.app</a>
          </div>

          <div className="tile-rose rounded-[28px] border border-[#AC8870]/20 p-8 text-center dark:bg-[#211713]">
            <MessageSquare className="mx-auto mb-4 h-8 w-8 text-[#500908] dark:text-[#DDBFA5]" />
            <h3 className="font-playfair mb-2 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">AI Concierge</h3>
            <p className="mb-4 text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">Instant assistance for product discovery.</p>
            <a href="/concierge" className="inline-flex min-h-[44px] items-center break-all font-semibold text-[#500908] underline-offset-4 hover:underline dark:text-[#DDBFA5]">Start Chat</a>
          </div>

          <div className="tile-clay rounded-[28px] border border-[#AC8870]/20 p-8 text-center dark:bg-[#211713]">
            <Phone className="mx-auto mb-4 h-8 w-8 text-[#500908] dark:text-[#DDBFA5]" />
            <h3 className="font-playfair mb-2 text-2xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Business Inquiries</h3>
            <p className="mb-4 text-sm text-[#5C5B5A] dark:text-[#D8C7B4]">For partnerships and press.</p>
            <a href="mailto:business@nexora.app" className="inline-flex min-h-[44px] items-center break-all font-semibold text-[#500908] underline-offset-4 hover:underline dark:text-[#DDBFA5]">business@nexora.app</a>
          </div>
        </div>

        <div className="rounded-[28px] border border-[#AC8870]/25 bg-[#FFF9EF] p-6 dark:border-[#DDBFA5]/20 dark:bg-[#211713] sm:p-8 md:p-12">
          <h2 className="font-playfair mb-6 text-3xl font-medium text-[#0E0605] dark:text-[#FCF3E6]">Send us a message</h2>

          {sent ? (
            <div className="flex flex-col items-center text-center py-8 gap-4">
              <CheckCircle2 className="h-12 w-12 text-[#500908] dark:text-[#DDBFA5]" />
              <p className="text-lg font-medium">Message sent — we&apos;ll get back to you soon.</p>
              <button onClick={() => setSent(false)} className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#500908] underline-offset-4 hover:underline dark:text-[#DDBFA5]">
                Send another message
              </button>
            </div>
          ) : (
            <form className="space-y-6" onSubmit={handleSubmit}>
              {error && <div role="alert" className="rounded-[20px] border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">{error}</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="contact-name" className="mb-2 block text-sm font-semibold text-[#0E0605] dark:text-[#FCF3E6]">Name</label>
                  <input id="contact-name" type="text" required minLength={2} value={form.name} onChange={handleChange} className="min-h-[52px] w-full rounded-[16px] border border-[#AC8870]/35 bg-[#FCF3E6] px-4 py-3 text-[#0E0605] placeholder:text-[#8A7A6E] focus:border-[#500908] focus:outline-none focus:ring-2 focus:ring-[#500908]/15 dark:border-[#DDBFA5]/25 dark:bg-white/5 dark:text-[#FCF3E6]" placeholder="Your name" />
                </div>
                <div>
                  <label htmlFor="contact-email" className="mb-2 block text-sm font-semibold text-[#0E0605] dark:text-[#FCF3E6]">Email</label>
                  <input id="contact-email" type="email" required value={form.email} onChange={handleChange} className="min-h-[52px] w-full rounded-[16px] border border-[#AC8870]/35 bg-[#FCF3E6] px-4 py-3 text-[#0E0605] placeholder:text-[#8A7A6E] focus:border-[#500908] focus:outline-none focus:ring-2 focus:ring-[#500908]/15 dark:border-[#DDBFA5]/25 dark:bg-white/5 dark:text-[#FCF3E6]" placeholder="Your email" />
                </div>
              </div>
              <div>
                <label htmlFor="contact-subject" className="mb-2 block text-sm font-semibold text-[#0E0605] dark:text-[#FCF3E6]">Subject</label>
                <input id="contact-subject" type="text" value={form.subject} onChange={handleChange} className="min-h-[52px] w-full rounded-[16px] border border-[#AC8870]/35 bg-[#FCF3E6] px-4 py-3 text-[#0E0605] placeholder:text-[#8A7A6E] focus:border-[#500908] focus:outline-none focus:ring-2 focus:ring-[#500908]/15 dark:border-[#DDBFA5]/25 dark:bg-white/5 dark:text-[#FCF3E6]" placeholder="How can we help?" />
              </div>
              <div>
                <label htmlFor="contact-message" className="mb-2 block text-sm font-semibold text-[#0E0605] dark:text-[#FCF3E6]">Message</label>
                <textarea id="contact-message" rows="5" required minLength={10} value={form.message} onChange={handleChange} className="min-h-[52px] w-full rounded-[16px] border border-[#AC8870]/35 bg-[#FCF3E6] px-4 py-3 text-[#0E0605] placeholder:text-[#8A7A6E] focus:border-[#500908] focus:outline-none focus:ring-2 focus:ring-[#500908]/15 dark:border-[#DDBFA5]/25 dark:bg-white/5 dark:text-[#FCF3E6]" placeholder="Your message..."></textarea>
              </div>
              <button type="submit" disabled={loading} className="min-h-[56px] w-full rounded-full bg-[#0E0605] py-4 font-semibold uppercase tracking-wider text-[#FCF3E6] transition-colors hover:bg-[#500908] disabled:opacity-50">
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default Contact;
