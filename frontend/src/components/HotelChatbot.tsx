'use client';
import { useState, useEffect, useRef } from 'react';
import API from '@/services/api';
import { MessageSquare, Send, X, Bot, User, Sparkles } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface Message {
  id: number;
  sender: 'bot' | 'user';
  text: string;
}

export default function HotelChatbot() {
  const { lang } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      sender: 'bot',
      text:
        lang === 'am'
          ? 'ሰላም! እንኳን ወደ "ወርቃማው ሆቴል" በደህና መጡ። በምን ልረዳዎ እችላለሁ?'
          : 'Hello! Welcome to Golden Hotel. How can I assist you with rooms, dining, or services today?',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 1 && prev[0].sender === 'bot') {
        return [
          {
            id: 1,
            sender: 'bot',
            text:
              lang === 'am'
                ? 'ሰላም! እንኳን ወደ "ወርቃማው ሆቴል" በደህና መጡ። በምን ልረዳዎ እችላለሁ?'
                : 'Hello! Welcome to Golden Hotel. How can I assist you with rooms, dining, or services today?',
          },
        ];
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  const sendMessageText = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMessage: Message = { id: Date.now(), sender: 'user', text: textToSend };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const res = await API.post('/services/chatbot', { message: textToSend, lang });
      const botMessage: Message = { id: Date.now() + 1, sender: 'bot', text: res.data.reply };
      setMessages((prev) => [...prev, botMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text:
            lang === 'am'
              ? 'ይቅርታ፣ ችግር ተፈጥሯል፣ እባክዎ ደግመው ይሞክሩ።'
              : 'Sorry, an error occurred. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const query = input;
    setInput('');
    await sendMessageText(query);
  };

  return (
    <div
      className={`fixed z-50 transition-all duration-200 ${
        isOpen
          ? 'inset-x-2.5 bottom-2.5 sm:inset-auto sm:bottom-6 sm:right-6'
          : 'bottom-4 right-4 sm:bottom-6 sm:right-6'
      }`}
    >
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2.5 sm:px-5 sm:py-3 bg-[#D4AF37] hover:bg-[#C5A028] text-white rounded-full shadow-2xl transition-all duration-300 transform hover:scale-105 active:scale-95 text-xs sm:text-sm font-semibold cursor-pointer border-2 border-white/40"
          aria-label="Open Hotel AI Assistant"
        >
          <div className="relative">
            <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          </div>
          <span className="whitespace-nowrap font-medium">
            {lang === 'am' ? 'የሆቴሉ AI ረዳት' : 'Hotel AI Assistant'}
          </span>
        </button>
      )}

      {isOpen && (
        <div className="w-full sm:w-80 md:w-96 max-w-[440px] mx-auto sm:mx-0 bg-white border border-[#E5DDD5] rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col h-[520px] max-h-[82vh] overflow-hidden text-[#1A1512] animate-in slide-in-from-bottom-2 duration-200">
          
          {/* Header */}
          <div className="bg-[#183B36] text-white px-3.5 sm:px-4 py-3 sm:py-3.5 flex justify-between items-center border-b border-[#234D47] shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-full bg-[#D4AF37] flex items-center justify-center text-[#183B36] font-bold shadow-xs">
                  <Bot className="h-4 w-4 text-[#183B36]" />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-[#183B36] rounded-full" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif font-bold text-xs sm:text-sm tracking-wide truncate">
                  {lang === 'am' ? 'ወርቃማው ረዳት (AI)' : 'Golden AI Concierge'}
                </h3>
                <p className="text-[10px] text-[#D4AF37] font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse" />
                  {lang === 'am' ? '24/7 ዝግጁ ነው' : '24/7 Always Online'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition active:scale-95 shrink-0 cursor-pointer"
              aria-label="Close Assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-3 sm:p-4 overflow-y-auto space-y-3 bg-[#FAF8F5]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div className="w-6 h-6 rounded-full bg-[#183B36] text-[#D4AF37] flex items-center justify-center shrink-0 text-xs mt-0.5 shadow-2xs">
                    <Bot className="h-3 w-3" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] sm:max-w-[78%] p-3 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                    msg.sender === 'user'
                      ? 'bg-[#183B36] text-white rounded-br-xs'
                      : 'bg-white text-[#1A1512] border border-[#E5DDD5] rounded-bl-xs'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.sender === 'user' && (
                  <div className="w-6 h-6 rounded-full bg-[#D4AF37] text-white flex items-center justify-center shrink-0 text-xs mt-0.5 shadow-2xs">
                    <User className="h-3 w-3" />
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 p-2.5 bg-white border border-[#E5DDD5] rounded-2xl w-fit text-xs text-[#6B5E55] shadow-2xs">
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-[11px] font-medium text-[#8B7355]">
                  {lang === 'am' ? 'እያሰበ ነው...' : 'Thinking...'}
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions for fast 1-tap mobile navigation */}
          {messages.length <= 2 && (
            <div className="px-3 pt-2 pb-1 bg-[#FAF8F5] border-t border-[#EDE8DF] flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {[
                { en: 'About Hotel & History', am: 'ስለ ሆቴሉ ታሪክ' },
                { en: 'Room rates', am: 'የክፍል ዋጋ' },
                { en: 'Dining Menu', am: 'የምግብ ዝርዝር' },
                { en: 'Check-in time', am: 'የመግቢያ ሰዓት' },
                { en: 'Airport shuttle', am: 'የትራንስፖርት አገልግሎት' },
              ].map((pill, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendMessageText(lang === 'am' ? pill.am : pill.en)}
                  className="px-2.5 py-1 rounded-full bg-white hover:bg-[#183B36] hover:text-white border border-[#E5DDD5] text-[10px] font-medium text-[#183B36] whitespace-nowrap shadow-2xs transition active:scale-95 shrink-0 cursor-pointer"
                >
                  {lang === 'am' ? pill.am : pill.en}
                </button>
              ))}
            </div>
          )}

          {/* Input Form */}
          <form
            onSubmit={handleSendMessage}
            className="p-2.5 sm:p-3 bg-white border-t border-[#E5DDD5] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === 'am' ? 'ጥያቄዎን እዚህ ይጻፉ...' : 'Ask about rooms, dining, services...'}
              className="flex-1 px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E5DDD5] rounded-xl text-xs sm:text-sm text-[#183B36] focus:outline-none focus:border-[#D4AF37] placeholder:text-[#8B7355]/60"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="w-9 h-9 sm:w-10 sm:h-10 bg-[#183B36] hover:bg-[#122B28] disabled:opacity-40 text-white rounded-xl transition flex items-center justify-center shadow-xs shrink-0 active:scale-95 cursor-pointer"
              aria-label="Send Message"
            >
              <Send className="h-4 w-4 text-[#D4AF37]" />
            </button>
          </form>

        </div>
      )}
    </div>
  );
}
