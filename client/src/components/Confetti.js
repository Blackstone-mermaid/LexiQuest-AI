import React, { useEffect, useState } from 'react';

export let triggerConfetti = () => {};

export default function Confetti() {
  const [pieces, setPieces] = useState([]);
  useEffect(() => {
    triggerConfetti = () => {
      const colors = ['#9b59f0','#f5c842','#5ff4b0','#ff4d6d','#22d3ee'];
      const newPieces = Array.from({ length: 32 }, (_, i) => ({
        id: Date.now() + i,
        left: Math.random() * 100,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 4 + Math.random() * 8,
        delay: Math.random() * 0.5,
        duration: 1 + Math.random() * 0.8,
        round: Math.random() > 0.5
      }));
      setPieces(newPieces);
      setTimeout(() => setPieces([]), 2500);
    };
  }, []);

  if (!pieces.length) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999 }}>
      {pieces.map(p => (
        <div key={p.id} style={{
          position: 'absolute', left: p.left + '%', top: '-10px',
          width: p.size, height: p.size, background: p.color,
          borderRadius: p.round ? '50%' : '2px',
          animation: `confettiFall ${p.duration}s ease-in forwards`,
          animationDelay: p.delay + 's'
        }} />
      ))}
      <style>{`@keyframes confettiFall{from{transform:translateY(0) rotate(0deg);opacity:1}to{transform:translateY(100vh) rotate(720deg);opacity:0}}`}</style>
    </div>
  );
}
