import { useMemo } from 'react';

export default function StarBackground() {
  const stars = useMemo(
    () =>
      Array.from({ length: 220 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 2.5 + 0.4,
        duration: Math.random() * 5 + 2,
        delay: Math.random() * 8,
        opacity: Math.random() * 0.6 + 0.2,
      })),
    []
  );

  const nebulae = useMemo(
    () => [
      { id: 1, x: 12, y: 18, color: 'rgba(139,92,246,0.07)', size: 380 },
      { id: 2, x: 78, y: 55, color: 'rgba(67,56,202,0.07)', size: 450 },
      { id: 3, x: 42, y: 88, color: 'rgba(124,58,237,0.06)', size: 300 },
      { id: 4, x: 90, y: 10, color: 'rgba(99,102,241,0.05)', size: 260 },
    ],
    []
  );

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
      {nebulae.map((n) => (
        <div
          key={n.id}
          className="absolute rounded-full blur-3xl"
          style={{
            left: `${n.x}%`,
            top: `${n.y}%`,
            width: n.size,
            height: n.size,
            background: `radial-gradient(circle, ${n.color}, transparent 70%)`,
            transform: 'translate(-50%, -50%)',
          }}
        />
      ))}

      {stars.map((s) => (
        <div
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            opacity: s.opacity,
            animation: `twinkle ${s.duration}s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}
