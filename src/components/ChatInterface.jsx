import { useState, useRef, useEffect } from 'react';
import { useApp } from '../contexts/AppContext.jsx';
import { useVoice } from '../hooks/useVoice.js';
import Message from './Message.jsx';

const DOT_DELAYS = ['0s', '0.2s', '0.4s'];

export default function ChatInterface({ onOpenParent }) {
  const { messages, isLoading, error, sendMessage, clearChat } = useApp();
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);
  const speakRef = useRef(null);
  const lastSpokenIdRef = useRef(null);
  const mountedRef = useRef(false);

  const { isSpeaking, isListening, liveText, voiceEnabled, setVoiceEnabled,
          supported, speak, stopSpeaking, startListening, stopListening } =
    useVoice({ onTranscript: (text) => sendMessage(text) });

  // Keep speakRef current
  useEffect(() => { speakRef.current = speak; }, [speak]);

  // Auto-speak new assistant messages — tracked by message ID, not array length
  useEffect(() => {
    const latest = messages[messages.length - 1];

    // On first mount: mark existing messages as already spoken, don't speak them
    if (!mountedRef.current) {
      mountedRef.current = true;
      if (latest) lastSpokenIdRef.current = latest.id;
      return;
    }

    if (!latest) return;
    if (latest.id === lastSpokenIdRef.current) return;  // already spoken
    if (latest.role !== 'assistant') return;             // only speak MAX

    console.log('[CHAT] speaking id:', latest.id, '| content:', JSON.stringify(latest.content.slice(0, 100)));
    lastSpokenIdRef.current = latest.id;
    speakRef.current(latest.content);
  }, [messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 120) + 'px';
  }, [input]);

  const handleSend = () => {
    if (input.trim() && !isLoading) {
      sendMessage(input.trim());
      setInput('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleMic = () => {
    if (isListening) stopListening();
    else startListening();
  };

  const handleMute = () => {
    if (isSpeaking) stopSpeaking();
    setVoiceEnabled((v) => !v);
  };

  return (
    <div className="relative z-10 flex flex-col h-full max-w-3xl mx-auto">
      {/* ── Header ── */}
      <header className="flex items-center justify-between px-5 py-3 border-b border-purple-900/30 bg-[#0b1729]/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-full bg-gradient-to-br from-purple-600 to-indigo-800 flex items-center justify-center text-2xl shadow-lg shadow-purple-900/50 animate-float ${isSpeaking ? 'ring-2 ring-purple-400/60 ring-offset-1 ring-offset-[#0b1729]' : ''}`}>
            🤖
          </div>
          <div>
            <h1 className="font-orbitron text-lg font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-300">
              MAX
            </h1>
            <p className="text-[11px] text-purple-300/50 tracking-wide flex items-center gap-1">
              {isSpeaking ? <span className="text-purple-400/70 animate-pulse">מדבר...</span> : 'English Space Academy'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mute / unmute MAX */}
          {supported && (
            <button
              onClick={handleMute}
              title={voiceEnabled ? 'השתק את מקס' : 'הפעל קול'}
              className="px-3 py-1.5 text-base hover:bg-purple-900/30 rounded-lg transition-all"
            >
              {voiceEnabled ? '🔊' : '🔇'}
            </button>
          )}
          <button
            onClick={clearChat}
            className="px-3 py-1.5 text-xs text-purple-300/50 hover:text-purple-200 hover:bg-purple-900/30 rounded-lg transition-all"
          >
            New Chat
          </button>
          <button
            onClick={onOpenParent}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-purple-900/30 hover:bg-purple-800/40 text-purple-300 rounded-lg border border-purple-700/30 transition-all"
          >
            🔒 <span>Parent Portal</span>
          </button>
        </div>
      </header>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
        {messages.map((msg) => (
          <Message key={msg.id} message={msg} onSpeak={speak} isSpeaking={isSpeaking} />
        ))}

        {/* Typing indicator */}
        {isLoading && (
          <div className="flex items-end gap-2.5 animate-slide-in">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-800 flex items-center justify-center text-base flex-shrink-0 shadow-lg shadow-purple-900/40">
              🤖
            </div>
            <div className="bg-[#1a3354]/80 border border-blue-700/25 rounded-2xl rounded-tl-sm px-4 py-3 shadow-md shadow-blue-900/20">
              <div className="flex gap-1.5 items-center h-4">
                {DOT_DELAYS.map((delay, i) => (
                  <div
                    key={i}
                    className="w-2 h-2 bg-purple-400 rounded-full"
                    style={{ animation: `bounceDot 1.4s ease-in-out ${delay} infinite` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div className="text-center text-sm text-red-400 bg-red-900/20 border border-red-800/30 rounded-xl px-4 py-2.5 animate-slide-in">
            ⚠️ {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Voice / Input bar ── */}
      <div className="px-4 pt-3 pb-4 border-t border-purple-900/30 bg-[#0b1729]/80 backdrop-blur-md space-y-3">

        {/* Live transcript bubble */}
        {isListening && (
          <div className="px-4 py-2.5 bg-purple-900/20 border border-purple-500/40 rounded-2xl text-sm text-center min-h-[2.5rem] flex items-center justify-center animate-slide-in">
            {liveText
              ? <span className="text-white/90">{liveText}</span>
              : <span className="text-purple-400/60 animate-pulse">🎙️ מקשיב — דבר עכשיו...</span>
            }
          </div>
        )}

        <div className="flex items-end gap-3">
          {/* Text input (backup) */}
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={isListening ? '' : 'הקלד או לחץ על המיק 🎙️'}
            disabled={isLoading || isListening}
            rows={1}
            className="flex-1 bg-[#1a3354]/50 border border-purple-800/30 rounded-2xl px-4 py-3 text-white text-sm placeholder-purple-400/30 focus:outline-none focus:border-purple-500/60 resize-none transition-all"
            style={{ overflow: 'hidden' }}
          />

          {/* Big mic button */}
          {supported && (
            <button
              onClick={handleMic}
              disabled={isLoading}
              title={isListening ? 'עצור (ישלח אוטומטית)' : 'לחץ ודבר'}
              className={`w-14 h-14 rounded-full flex-shrink-0 flex items-center justify-center text-2xl shadow-lg transition-all active:scale-95
                ${isListening
                  ? 'bg-red-600 hover:bg-red-500 shadow-red-900/60 scale-110'
                  : 'bg-gradient-to-br from-purple-600 to-indigo-700 hover:from-purple-500 hover:to-indigo-600 shadow-purple-900/50 hover:scale-105'}
                disabled:opacity-40 disabled:cursor-not-allowed`}
              style={isListening ? { animation: 'pulse 1.2s ease-in-out infinite' } : {}}
            >
              {isListening ? '⏹' : '🎙️'}
            </button>
          )}

          {/* Send text button (shown only when text is typed) */}
          {input.trim() && (
            <button
              onClick={handleSend}
              disabled={isLoading}
              className="w-12 h-12 flex-shrink-0 rounded-full bg-gradient-to-br from-purple-600 to-indigo-700 hover:from-purple-500 hover:to-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-xl shadow-lg shadow-purple-900/50 transition-all hover:scale-105 active:scale-95"
              title="Send"
            >
              🚀
            </button>
          )}
        </div>

        <p className="text-center text-[10px] text-purple-400/25">
          {isListening
            ? 'ישלח אוטומטית כשתפסיק לדבר · לחץ ⏹ לעצירה מוקדמת'
            : 'לחץ 🎙️ לדיבור · Enter לשליחת טקסט · Shift+Enter לשורה חדשה'}
        </p>
      </div>
    </div>
  );
}
