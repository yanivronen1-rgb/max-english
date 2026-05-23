import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const AppContext = createContext(null);

const STORAGE_KEY = 'max-english-v1';
const DEFAULT_PIN = '1234';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function save(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('localStorage save failed:', e);
  }
}

function parseTags(content) {
  let text = content;

  const memoryMatch = text.match(/\[MEMORY\]([\s\S]*?)\[\/MEMORY\]/);
  const memoryBlock = memoryMatch ? memoryMatch[1].trim() : null;
  text = text.replace(/\[MEMORY\][\s\S]*?\[\/MEMORY\]/g, '');

  const weeklyMatch = text.match(/\[WEEKLY_REPORT\]([\s\S]*?)\[\/WEEKLY_REPORT\]/);
  const weeklyBlock = weeklyMatch ? weeklyMatch[1].trim() : null;
  text = text.replace(/\[WEEKLY_REPORT\][\s\S]*?\[\/WEEKLY_REPORT\]/g, '');

  const hasParentAlert = /\[PARENT_ALERT\]/.test(text);
  text = text.replace(/\[PARENT_ALERT\]/g, '');

  const starsMatches = [...text.matchAll(/\[STARS:\s*(\d+)\]/g)];
  const starsCount = starsMatches.reduce((sum, m) => sum + parseInt(m[1], 10), 0);

  const levelMatch = text.match(/\[LEVEL_UP:\s*([\d.]+)\]/);
  const levelUp = levelMatch ? levelMatch[1] : null;

  const stageComplete = /\[STAGE_COMPLETE\]/.test(text);
  const hasCertificate = /\[CERTIFICATE\]/.test(text);

  text = text
    .replace(/\[STARS:\s*\d+\]/g, '')
    .replace(/\[LEVEL_UP:\s*[\d.]+\]/g, '')
    .replace(/\[STAGE_COMPLETE\]/g, '')
    .replace(/\[CERTIFICATE\]/g, '')
    .trim();

  return { text, memoryBlock, weeklyBlock, hasParentAlert, starsCount, levelUp, stageComplete, hasCertificate };
}

const WELCOME = {
  id: '0',
  role: 'assistant',
  content: 'היי! אני מקס 👋 אני חבר ה-AI שלך ללמידת אנגלית — לא מורה רגיל 😄 מה אתה הכי אוהב לעשות?',
  timestamp: new Date().toISOString(),
};

export function AppProvider({ children }) {
  const stored = load();

  const [messages, setMessages] = useState(stored?.messages ?? [WELCOME]);
  const [sessions, setSessions] = useState(stored?.sessions ?? []);
  const [wordsLearned, setWordsLearned] = useState(stored?.wordsLearned ?? []);
  const [parentPin, setParentPin] = useState(stored?.parentPin ?? DEFAULT_PIN);
  const [parentAlerts, setParentAlerts] = useState(stored?.parentAlerts ?? []);
  const [memoryBlocks, setMemoryBlocks] = useState(stored?.memoryBlocks ?? []);
  const [currentLevel, setCurrentLevel] = useState(stored?.currentLevel ?? '1.1');
  const [totalStars, setTotalStars] = useState(stored?.totalStars ?? 0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const sessionStart = useRef(Date.now());
  const sessionMsgs = useRef(0);

  useEffect(() => {
    save({ messages, sessions, wordsLearned, parentPin, parentAlerts, memoryBlocks, currentLevel, totalStars });
  }, [messages, sessions, wordsLearned, parentPin, parentAlerts, memoryBlocks, currentLevel, totalStars]);

  useEffect(() => {
    const handler = () => {
      if (sessionMsgs.current === 0) return;
      const current = load() ?? {};
      const newSession = {
        id: String(Date.now()),
        date: new Date().toISOString(),
        messageCount: sessionMsgs.current,
        duration: Date.now() - sessionStart.current,
      };
      save({ ...current, sessions: [...(current.sessions ?? []), newSession] });
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const extractWords = (text) =>
    text
      .replace(/[֐-׿\s]+/g, ' ')
      .toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 4);

  const sendMessage = useCallback(async (content) => {
    if (!content.trim() || isLoading) return;
    setError(null);

    const userMsg = {
      id: String(Date.now()),
      role: 'user',
      content: content.trim(),
      timestamp: new Date().toISOString(),
    };

    const next = [...messages, userMsg];
    setMessages(next);
    sessionMsgs.current += 1;
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Unknown error');

      const parsed = parseTags(data.content);

      const aiMsg = {
        id: String(Date.now() + 1),
        role: 'assistant',
        content: parsed.text,
        timestamp: new Date().toISOString(),
        starsCount: parsed.starsCount,
        levelUp: parsed.levelUp,
        stageComplete: parsed.stageComplete,
        hasCertificate: parsed.hasCertificate,
        hasParentAlert: parsed.hasParentAlert,
      };

      setMessages((prev) => [...prev, aiMsg]);
      sessionMsgs.current += 1;

      if (parsed.starsCount > 0) {
        setTotalStars((prev) => prev + parsed.starsCount);
      }
      if (parsed.levelUp) {
        setCurrentLevel(parsed.levelUp);
      }
      if (parsed.memoryBlock) {
        setMemoryBlocks((prev) => [
          ...prev,
          { id: String(Date.now()), date: new Date().toISOString(), content: parsed.memoryBlock, isWeekly: false },
        ]);
      }
      if (parsed.weeklyBlock) {
        setMemoryBlocks((prev) => [
          ...prev,
          { id: String(Date.now()), date: new Date().toISOString(), content: parsed.weeklyBlock, isWeekly: true },
        ]);
      }
      if (parsed.hasParentAlert) {
        setParentAlerts((prev) => [
          ...prev,
          { id: String(Date.now()), date: new Date().toISOString(), snippet: parsed.text.substring(0, 300) },
        ]);
      }

      setWordsLearned((prev) => {
        const set = new Set([...prev, ...extractWords(parsed.text)]);
        return Array.from(set);
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading]);

  const clearChat = useCallback(() => {
    if (sessionMsgs.current > 0) {
      const newSession = {
        id: String(Date.now()),
        date: new Date().toISOString(),
        messageCount: sessionMsgs.current,
        duration: Date.now() - sessionStart.current,
      };
      setSessions((prev) => [...prev, newSession]);
    }
    sessionStart.current = Date.now();
    sessionMsgs.current = 0;
    setMessages([{
      ...WELCOME,
      id: String(Date.now()),
      timestamp: new Date().toISOString(),
    }]);
    setError(null);
  }, []);

  const dismissAlert = useCallback((id) => {
    setParentAlerts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const getTodayStats = useCallback(() => {
    const today = new Date().toDateString();
    const todaySessions = sessions.filter((s) => new Date(s.date).toDateString() === today);
    const todayMsgs = messages.filter(
      (m) => m.role === 'user' && new Date(m.timestamp).toDateString() === today
    );
    return {
      sessionsToday: todaySessions.length,
      messagesToday: todayMsgs.length,
      timeToday: todaySessions.reduce((a, s) => a + s.duration, 0),
    };
  }, [sessions, messages]);

  return (
    <AppContext.Provider
      value={{
        messages,
        sessions,
        wordsLearned,
        parentPin,
        setParentPin,
        parentAlerts,
        dismissAlert,
        memoryBlocks,
        currentLevel,
        totalStars,
        isLoading,
        error,
        sendMessage,
        clearChat,
        getTodayStats,
        totalUserMessages: messages.filter((m) => m.role === 'user').length,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
