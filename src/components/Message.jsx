function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export default function Message({ message, onSpeak, isSpeaking }) {
  const isUser = message.role === 'user';
  const { starsCount = 0, levelUp, stageComplete, hasCertificate } = message;
  const hasEvent = starsCount > 0 || levelUp || stageComplete || hasCertificate;

  return (
    <div className={`flex flex-col gap-1.5 animate-slide-in ${isUser ? 'items-end' : 'items-start'}`}>
      <div className={`flex items-end gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
        {/* Avatar */}
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center text-base flex-shrink-0 shadow-lg ${
            isUser
              ? 'bg-gradient-to-br from-indigo-500 to-purple-700 shadow-indigo-900/40'
              : 'bg-gradient-to-br from-purple-500 to-indigo-800 shadow-purple-900/40 animate-pulse-glow'
          }`}
        >
          {isUser ? '👤' : '🤖'}
        </div>

        {/* Bubble + timestamp */}
        <div className={`flex flex-col gap-1 max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
          <div
            className={`px-4 py-3 text-sm leading-relaxed rounded-2xl ${
              isUser
                ? 'bg-gradient-to-br from-purple-600/90 to-indigo-700/90 text-white rounded-tr-sm border border-purple-500/25 shadow-md shadow-purple-900/30'
                : 'bg-[#1a3354]/80 text-blue-50 rounded-tl-sm border border-blue-700/25 shadow-md shadow-blue-900/20'
            }`}
            style={{ wordBreak: 'break-word' }}
          >
            {message.content}
          </div>

          <div className={`flex items-center gap-2 px-1 ${isUser ? 'flex-row-reverse' : ''}`}>
            <span className="text-[10px] text-purple-400/30">{fmtTime(message.timestamp)}</span>
            {/* Replay button for MAX messages */}
            {!isUser && onSpeak && (
              <button
                onClick={() => onSpeak(message.content)}
                title="נגן שוב"
                className="text-[11px] text-purple-400/30 hover:text-purple-300 transition-colors leading-none"
              >
                {isSpeaking ? '🔊' : '▶'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Event badges */}
      {hasEvent && (
        <div className={`flex flex-wrap gap-2 px-11 ${isUser ? 'justify-end' : 'justify-start'}`}>
          {starsCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-yellow-500/15 border border-yellow-500/30 text-yellow-300 text-xs rounded-full font-semibold">
              {'⭐'.repeat(Math.min(starsCount, 3))}{starsCount > 3 ? ` ×${starsCount}` : ''}
            </span>
          )}
          {levelUp && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-500/15 border border-green-500/30 text-green-300 text-xs rounded-full font-semibold">
              🚀 Level {levelUp}!
            </span>
          )}
          {stageComplete && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs rounded-full font-semibold">
              🏆 Stage Complete!
            </span>
          )}
          {hasCertificate && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-500/15 border border-blue-500/30 text-blue-300 text-xs rounded-full font-semibold">
              📜 Certificate Earned!
            </span>
          )}
        </div>
      )}
    </div>
  );
}
