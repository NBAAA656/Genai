
import React, { useState, useRef, useEffect } from 'react';
import { GeminiService } from '../services/geminiService';

interface Message {
  role: 'user' | 'model';
  text: string;
}

const ChatBot: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Hello! I'm Sparky the Magic Dragon. What do you want to talk about today?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      // Map history to the format Gemini expects if needed, or use service
      const response = await GeminiService.chat(userMsg, []);
      setMessages(prev => [...prev, { role: 'model', text: response || "I'm not sure what to say, but I'm happy to be here!" }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'model', text: "My dragon magic is a bit sleepy right now. Ask me again!" }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-[600px] flex flex-col glass-card rounded-3xl shadow-xl overflow-hidden">
      <div className="p-4 bg-purple-600 text-white flex justify-between items-center">
        <button onClick={onBack} className="text-white hover:opacity-80">
          <i className="fas fa-times"></i>
        </button>
        <span className="font-bold text-lg">Talk to Sparky!</span>
        <div className="w-8 h-8 bg-purple-400 rounded-full flex items-center justify-center">
          <i className="fas fa-dragon"></i>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-purple-50/50">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${m.role === 'user' ? 'bg-purple-600 text-white rounded-tr-none' : 'bg-white text-purple-900 rounded-tl-none'}`}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-tl-none text-purple-300">
              <i className="fas fa-circle-notch fa-spin"></i> Sparky is thinking...
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-t border-purple-100 flex gap-2">
        <input
          type="text"
          className="flex-1 p-3 border-2 border-purple-100 rounded-xl focus:border-purple-500 outline-none"
          placeholder="Ask Sparky anything..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
        />
        <button
          onClick={handleSend}
          className="bg-purple-600 text-white w-12 h-12 rounded-xl flex items-center justify-center hover:bg-purple-700 transition"
        >
          <i className="fas fa-paper-plane"></i>
        </button>
      </div>
    </div>
  );
};

export default ChatBot;
