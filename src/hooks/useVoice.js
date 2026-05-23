import { useState, useEffect, useRef, useCallback } from 'react';

export function useVoice({ onTranscript }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [liveText, setLiveText] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const recognitionRef = useRef(null);
  const liveTextRef = useRef('');
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => { onTranscriptRef.current = onTranscript; }, [onTranscript]);

  // Pre-load voices (Chrome loads them async)
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const load = () => {};
    window.speechSynthesis.addEventListener('voiceschanged', load);
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  const getVoice = useCallback((lang) => {
    const voices = window.speechSynthesis.getVoices();

    if (lang === 'he') {
      const picked = voices.find(v => v.lang.startsWith('he')) || null;
      console.log('[TTS] Hebrew voice:', picked ? `${picked.name} (${picked.lang})` : 'none');
      return picked;
    }

    const PRIORITY = ['Google UK English Male', 'Microsoft Ryan', 'Microsoft Guy'];
    const byName = name => voices.find(v => v.name === name);
    const picked = byName(PRIORITY[0]) || byName(PRIORITY[1]) || byName(PRIORITY[2]) || null;
    console.log('[TTS] English voice:', picked ? `${picked.name} (${picked.lang})` : 'none — fallback');
    return picked;
  }, []);

  const speak = useCallback((rawText) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;

    // Keep English letters, Hebrew letters, digits and spaces; strip everything else
    const text = rawText
      .replace(/[^a-zA-Zא-ת0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    console.log('[TTS] raw  :', JSON.stringify(rawText.slice(0, 120)));
    console.log('[TTS] clean:', JSON.stringify(text.slice(0, 120)));

    if (!text) {
      console.warn('[TTS] nothing left after cleaning — skipping speak');
      return;
    }

    const isHebrew = /[א-ת]/.test(text);
    const lang = isHebrew ? 'he' : 'en';

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = isHebrew ? 'he-IL' : 'en-US';

    const voice = getVoice(lang);
    if (voice) {
      utterance.voice = voice;
      utterance.rate  = isHebrew ? 0.9 : 0.88;
      utterance.pitch = 1.0;
    } else {
      utterance.rate  = 1.1;
      utterance.pitch = 1.2;
    }
    utterance.volume = 1.0;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = (e) => { console.error('[TTS] error:', e.error); setIsSpeaking(false); };
    window.speechSynthesis.speak(utterance);
  }, [voiceEnabled, getVoice]);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition || isListening) return;
    stopSpeaking();

    const recognition = new SpeechRecognition();
    recognition.lang = 'he-IL';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    liveTextRef.current = '';

    recognition.onstart = () => {
      setIsListening(true);
      setLiveText('');
    };

    recognition.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      setLiveText(text);
      liveTextRef.current = text;
    };

    recognition.onend = () => {
      setIsListening(false);
      const final = liveTextRef.current.trim();
      setLiveText('');
      liveTextRef.current = '';
      if (final) onTranscriptRef.current(final);
    };

    recognition.onerror = (e) => {
      if (e.error !== 'no-speech') console.warn('[STT] error:', e.error);
      setIsListening(false);
      setLiveText('');
      liveTextRef.current = '';
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [isListening, stopSpeaking]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  useEffect(() => () => {
    window.speechSynthesis?.cancel();
    recognitionRef.current?.stop();
  }, []);

  const supported =
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) &&
    'speechSynthesis' in window;

  return {
    isSpeaking, isListening, liveText,
    voiceEnabled, setVoiceEnabled,
    supported,
    speak, stopSpeaking,
    startListening, stopListening,
  };
}
