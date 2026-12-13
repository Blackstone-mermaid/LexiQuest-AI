import React from 'react';
import Modal, { Btn } from './Modal';

export default function ResultModal({ open, onClose, onPlayAgain, title, sub, score, mode }) {
  if (!open) return null;
  const user = JSON.parse(sessionStorage.getItem('lq_user') || '{}');
  return (
    <Modal open={open} onClose={onClose} title={title || 'QUEST COMPLETE!'} sub={sub || 'VICTORY'} maxWidth={420}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ padding: 20, background: 'rgba(155,89,240,0.08)', border: '1px solid rgba(160,100,255,0.22)', borderRadius: 12, marginBottom: 14 }}>
          <div style={{ fontFamily: "'Cinzel Decorative',serif", fontSize: 36, color: '#f5c842', textShadow: '0 0 18px rgba(245,200,66,0.5)' }}>{score}</div>
          <div style={{ fontSize: 10, color: '#7a6a99', fontFamily: "'Share Tech Mono'", letterSpacing: '.12em', marginTop: 4 }}>TOTAL XP EARNED</div>
        </div>
        <p style={{ fontSize: 12, color: '#7a6a99', marginBottom: 20 }}>Your vocabulary grows stronger with every quest!</p>
        <div style={{ display: 'flex', gap: 10 }}>
          <Btn onClick={onPlayAgain} variant="primary" full>▶ PLAY AGAIN</Btn>
          <Btn onClick={onClose} variant="ghost" full>CLOSE</Btn>
        </div>
      </div>
    </Modal>
  );
}
