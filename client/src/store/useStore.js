import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useStore = create(
  persist(
    (set) => ({
      user: null,
      vocabVault: [],
      achievements: [],
      weeklyStats: { words: 0, sessions: 0, xp: 0 },

      setUser: (user) => set({ user }),
      logout: () => set({ user: null, vocabVault: [], achievements: [], weeklyStats: { words: 0, sessions: 0, xp: 0 } }),

      addXP: (amount) => set(state => {
        if (!state.user) return {};
        const newXP = (state.user.xp || 0) + amount;
        const newCoins = (state.user.coins || 0) + Math.floor(amount / 5);
        const level = Math.floor(newXP / 1000) + 1;
        return {
          user: { ...state.user, xp: newXP, coins: newCoins, level },
          weeklyStats: { ...state.weeklyStats, xp: state.weeklyStats.xp + amount }
        };
      }),

      addAnswer: (correct) => set(state => {
        if (!state.user) return {};
        return {
          user: {
            ...state.user,
            total_answers: (state.user.total_answers || 0) + 1,
            correct_answers: (state.user.correct_answers || 0) + (correct ? 1 : 0)
          }
        };
      }),

      addWin: () => set(state => {
        if (!state.user) return {};
        return { user: { ...state.user, wins: (state.user.wins || 0) + 1 } };
      }),

      addSession: () => set(state => ({
        weeklyStats: { ...state.weeklyStats, sessions: state.weeklyStats.sessions + 1 }
      })),

      addToVault: (word, def) => set(state => {
        if (!word) return {};
        if (state.vocabVault.find(v => v.word.toLowerCase() === word.toLowerCase())) return {};
        const newVault = [...state.vocabVault, { word, def, masteryPct: 40, addedAt: Date.now() }];
        return {
          vocabVault: newVault.slice(-50),
          weeklyStats: { ...state.weeklyStats, words: state.weeklyStats.words + 1 },
          user: state.user ? { ...state.user, words: (state.user.words || 0) + 1 } : state.user
        };
      }),

      unlockAchievement: (id) => set(state => {
        if (state.achievements.includes(id)) return {};
        return { achievements: [...state.achievements, id] };
      }),
    }),
    { name: 'lexiquest-v1', partialize: s => ({ user: s.user, vocabVault: s.vocabVault, achievements: s.achievements, weeklyStats: s.weeklyStats }) }
  )
);
