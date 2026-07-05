import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Send, X } from 'lucide-react';

const SUGGESTIONS = [
  'Show me overdue returns',
  'Any open notices?',
  'What are my ITC risks?',
  'Generate a compliance summary',
];

export const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = (text) => {
    const msg = text || input.trim();
    if (!msg) return;

    const userMsg = { role: 'user', text: msg };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: "I'm analyzing your CA practice data. For detailed insights, please check the specific dashboard pages. You can ask me about compliance deadlines, notice status, GST reconciliation, or document tracking.",
        },
      ]);
    }, 1500);
  };

  return (
    <>
      {/* FAB Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-16 md:bottom-6 right-6 z-50 w-16 h-16 bg-surface rounded-full shadow-[0_20px_40px_-5px_rgba(0,0,0,0.3)] flex items-center justify-center text-brand-500 hover:shadow-brand-200 transition-all group"
      >
        <span className="absolute inset-0 rounded-full bg-brand-50 opacity-0 group-hover:animate-ping" />
        <Sparkles className="w-6 h-6" strokeWidth={1.5} />
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed bottom-[92px] right-4 md:right-6 md:bottom-24 z-50 bg-surface rounded-2xl shadow-2xl border border-surface-border w-[calc(100%-32px)] md:w-[380px] h-[calc(100vh-140px)] max-h-[600px] overflow-hidden flex flex-col origin-bottom-right"
          >
            {/* Header */}
            <div className="bg-brand-600 p-4 flex items-center justify-between text-white shadow-md z-10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <span className="font-bold text-base">Pucho AI Assistant</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="p-1 rounded-full hover:bg-surface/10 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar touch-action-pan-y overscroll-contain">
              {messages.length === 0 && (
                <div className="space-y-2 pt-4">
                  <p className="text-center text-sm text-text-tertiary">Try asking:</p>
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(s)}
                      className="w-full text-left px-4 py-2.5 rounded-xl bg-surface-secondary hover:bg-brand-50 text-sm text-text-secondary hover:text-brand-700 transition-colors border border-surface-border hover:border-brand-200"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] p-3.5 text-[15px] leading-relaxed shadow-sm ${
                      m.role === 'user'
                        ? 'bg-brand-500 text-white rounded-2xl rounded-br-none'
                        : 'bg-surface-tertiary border border-surface-border text-text-primary rounded-2xl rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-surface-tertiary border border-surface-border rounded-2xl rounded-bl-none p-3.5 flex gap-1.5">
                    <span className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 bg-surface border-t border-surface-border flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask about your CA practice..."
                className="flex-1 bg-surface-secondary border-none rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
              <button
                onClick={() => handleSend()}
                className="p-2.5 bg-brand-500 text-white rounded-xl hover:bg-brand-600 hover:scale-105 active:scale-95 shadow-md shadow-brand-200 transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};