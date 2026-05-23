import { useState } from 'react';
import { useApp } from '../contexts/AppContext.jsx';

function fmtDuration(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return '< 1 min';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function fmtDate(iso) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
    ' · ' +
    d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  );
}

function StatCard({ icon, value, label, sub }) {
  return (
    <div className="bg-[#1a3354]/40 border border-blue-800/25 rounded-xl p-4 flex flex-col gap-1">
      <span className="text-2xl">{icon}</span>
      <span className="text-2xl font-bold font-orbitron text-white">{value}</span>
      <span className="text-sm font-semibold text-purple-300">{label}</span>
      {sub && <span className="text-xs text-purple-400/40">{sub}</span>}
    </div>
  );
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, '⌫'];

export default function ParentDashboard({ onClose }) {
  const {
    sessions, wordsLearned, parentPin, setParentPin, getTodayStats, totalUserMessages,
    parentAlerts, dismissAlert, memoryBlocks, currentLevel, totalStars,
  } = useApp();

  const [authed, setAuthed] = useState(false);
  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState(false);
  const [changingPin, setChangingPin] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [showMemory, setShowMemory] = useState(false);

  const pressDigit = (d) => {
    if (d === '⌫') return setPin((p) => p.slice(0, -1));
    if (pin.length < 4) setPin((p) => p + d);
  };

  const submitPin = () => {
    if (pin === parentPin) {
      setAuthed(true);
      setPinErr(false);
    } else {
      setPinErr(true);
      setPin('');
    }
  };

  const saveNewPin = () => {
    if (newPin.length >= 4) {
      setParentPin(newPin);
      setNewPin('');
      setChangingPin(false);
    }
  };

  const today = getTodayStats();
  const totalTime = sessions.reduce((a, s) => a + s.duration, 0);
  const recent = [...sessions].reverse().slice(0, 6);
  const latestMemory = [...memoryBlocks].reverse().find((b) => !b.isWeekly);
  const latestWeekly = [...memoryBlocks].reverse().find((b) => b.isWeekly);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#0b1729] border border-purple-700/30 rounded-2xl shadow-2xl shadow-purple-950/60">
        {/* Header */}
        <div className="sticky top-0 flex items-center justify-between px-6 py-4 border-b border-purple-900/30 bg-[#0b1729] z-10">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔒</span>
            <div>
              <h2 className="font-orbitron text-base font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-300">
                Parent Portal
              </h2>
              <p className="text-[11px] text-purple-400/40">MAX English — אלון</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-purple-400/40 hover:text-purple-300 text-3xl leading-none transition-colors"
          >
            ×
          </button>
        </div>

        {!authed ? (
          /* ── PIN screen ── */
          <div className="flex flex-col items-center py-10 px-6">
            <div className="text-6xl mb-5 animate-float">🛸</div>
            <h3 className="text-lg font-semibold text-white mb-1">Enter Parent PIN</h3>
            <p className="text-xs text-purple-400/50 mb-7">Default PIN is 1234</p>

            <div className="flex gap-3 mb-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-bold transition-all ${
                    pin.length > i
                      ? 'border-purple-500 bg-purple-900/40 text-white'
                      : 'border-purple-800/40 text-transparent'
                  }`}
                >
                  ●
                </div>
              ))}
            </div>

            {pinErr && <p className="text-red-400 text-sm mb-4">Wrong PIN. Try again.</p>}

            <div className="grid grid-cols-3 gap-3 mb-5">
              {DIGITS.map((d, i) =>
                d === null ? (
                  <div key={i} />
                ) : (
                  <button
                    key={i}
                    onClick={() => pressDigit(d)}
                    className="w-16 h-16 rounded-xl bg-[#1a3354]/60 hover:bg-[#1a3354] text-white text-lg font-semibold border border-purple-800/30 active:scale-95 transition-all"
                  >
                    {d}
                  </button>
                )
              )}
            </div>

            <button
              onClick={submitPin}
              disabled={pin.length !== 4}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-500 hover:to-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-all hover:scale-105 active:scale-95"
            >
              Enter Portal 🚀
            </button>
          </div>
        ) : (
          /* ── Dashboard ── */
          <div className="px-6 py-6 space-y-7">

            {/* Parent Alerts */}
            {parentAlerts.length > 0 && (
              <section>
                <h3 className="text-xs font-bold text-orange-400/80 uppercase tracking-widest mb-3 flex items-center gap-2">
                  ⚠️ Parent Alerts
                  <span className="bg-orange-500/20 text-orange-300 text-[10px] px-2 py-0.5 rounded-full border border-orange-500/30">
                    {parentAlerts.length}
                  </span>
                </h3>
                <div className="space-y-2">
                  {parentAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-start justify-between gap-3 bg-orange-900/15 border border-orange-700/30 rounded-xl px-4 py-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-orange-400/60 mb-1">{fmtDate(alert.date)}</p>
                        <p className="text-sm text-orange-100/80 leading-relaxed">{alert.snippet}</p>
                      </div>
                      <button
                        onClick={() => dismissAlert(alert.id)}
                        className="text-orange-400/40 hover:text-orange-300 text-xl leading-none flex-shrink-0 transition-colors"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Today */}
            <section>
              <h3 className="text-xs font-bold text-purple-400/60 uppercase tracking-widest mb-3">
                Today's Activity
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <StatCard icon="💬" value={today.messagesToday} label="Messages" />
                <StatCard icon="🎯" value={today.sessionsToday} label="Sessions" />
                <StatCard icon="⏱️" value={fmtDuration(today.timeToday)} label="Time" />
              </div>
            </section>

            {/* All time */}
            <section>
              <h3 className="text-xs font-bold text-purple-400/60 uppercase tracking-widest mb-3">
                All Time
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <StatCard icon="📊" value={`Level ${currentLevel}`} label="Current Level" sub="Syllabus progress" />
                <StatCard icon="⭐" value={totalStars} label="Stars Earned" sub="Total achievements" />
                <StatCard icon="🚀" value={sessions.length} label="Total Sessions" />
                <StatCard icon="💬" value={totalUserMessages} label="Messages Sent" />
                <StatCard
                  icon="📖"
                  value={wordsLearned.length}
                  label="Words Encountered"
                  sub="Unique English words"
                />
                <StatCard icon="⏰" value={fmtDuration(totalTime)} label="Total Learning Time" />
              </div>
            </section>

            {/* Recent sessions */}
            {recent.length > 0 && (
              <section>
                <h3 className="text-xs font-bold text-purple-400/60 uppercase tracking-widest mb-3">
                  Recent Sessions
                </h3>
                <div className="space-y-2">
                  {recent.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between bg-[#1a3354]/30 border border-blue-800/20 rounded-xl px-4 py-3"
                    >
                      <div>
                        <p className="text-sm text-white">{fmtDate(s.date)}</p>
                        <p className="text-xs text-purple-400/40">{s.messageCount} messages</p>
                      </div>
                      <span className="text-sm text-purple-300">{fmtDuration(s.duration)}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Session notes (latest MEMORY block) */}
            {latestMemory && (
              <section>
                <button
                  onClick={() => setShowMemory((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-bold text-purple-400/60 uppercase tracking-widest mb-3 hover:text-purple-300 transition-colors"
                >
                  <span>📝 Latest Session Notes</span>
                  <span>{showMemory ? '▲' : '▼'}</span>
                </button>
                {showMemory && (
                  <div className="bg-[#1a3354]/30 border border-blue-800/20 rounded-xl px-4 py-3">
                    <p className="text-[11px] text-purple-400/40 mb-2">{fmtDate(latestMemory.date)}</p>
                    <pre className="text-xs text-blue-100/70 whitespace-pre-wrap font-sans leading-relaxed">
                      {latestMemory.content}
                    </pre>
                  </div>
                )}
              </section>
            )}

            {/* Weekly report */}
            {latestWeekly && (
              <section>
                <h3 className="text-xs font-bold text-purple-400/60 uppercase tracking-widest mb-3">
                  📋 Weekly Report
                </h3>
                <div className="bg-[#1a3354]/30 border border-blue-800/20 rounded-xl px-4 py-3">
                  <p className="text-[11px] text-purple-400/40 mb-2">{fmtDate(latestWeekly.date)}</p>
                  <pre className="text-xs text-blue-100/70 whitespace-pre-wrap font-sans leading-relaxed">
                    {latestWeekly.content}
                  </pre>
                </div>
              </section>
            )}

            {/* Settings */}
            <section>
              <h3 className="text-xs font-bold text-purple-400/60 uppercase tracking-widest mb-3">
                Settings
              </h3>
              {changingPin ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.slice(0, 6))}
                    placeholder="New PIN (4–6 digits)"
                    className="bg-[#1a3354]/50 border border-purple-800/30 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-purple-500/60 w-44"
                  />
                  <button
                    onClick={saveNewPin}
                    className="px-4 py-2 bg-purple-700 hover:bg-purple-600 text-white rounded-xl text-sm transition-all"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => { setChangingPin(false); setNewPin(''); }}
                    className="px-4 py-2 text-purple-400/60 hover:text-purple-300 text-sm transition-all"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setChangingPin(true)}
                  className="text-sm text-purple-400 hover:text-purple-300 underline underline-offset-2 transition-colors"
                >
                  Change Parent PIN
                </button>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
