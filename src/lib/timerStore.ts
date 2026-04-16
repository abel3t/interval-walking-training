import { create } from 'zustand';
import { subscribeWithSelector, persist, createJSONStorage } from 'zustand/middleware';
import type { IWTSettings } from './storage';

export type Phase = 'fast' | 'slow';
export type TimerState = 'idle' | 'countdown' | 'running' | 'paused' | 'done';

type TimerStore = {
	timerState: TimerState;
	phase: Phase;
	currentCycle: number;
	secondsLeft: number;
	countdownValue: number;
	sessionStartTime: number;
	elapsedSeconds: number;
	lockScreen: boolean;
	flashPhase: boolean;
	tickKey: number; // incremented every second → triggers tick animation
	activeSettings: IWTSettings | null;
	sessionId: string | null;

	startTimer: (settings: IWTSettings) => void;
	pauseTimer: () => void;
	resumeTimer: () => void;
	resetTimer: () => void;
	skipPhase: () => void;
	tickPhase: () => void;
	tickCountdown: () => void;
	completeSession: () => void;
	setLockScreen: (v: boolean) => void;
	triggerFlash: () => void;
	clearFlash: () => void;
	incrementElapsed: () => void;
};

export const useTimerStore = create<TimerStore>()(
	subscribeWithSelector(
		persist(
			(set, get) => ({
				timerState: 'idle',
		phase: 'slow',
		currentCycle: 0,
		validCompletedPhases: 0,
		secondsLeft: 0,
		countdownValue: 3,
		sessionStartTime: 0,
		elapsedSeconds: 0,
		lockScreen: false,
		flashPhase: false,
		tickKey: 0,
		activeSettings: null,
		sessionId: null,

		startTimer: (settings) => {
			const startPhase = settings.firstPhase || 'slow';
			const initialDuration =
				startPhase === 'fast'
					? settings.fastDuration
					: settings.slowDuration;

			const newSessionId = crypto.randomUUID();

			if (settings.countInEnabled) {
				set({
					timerState: 'countdown',
					phase: startPhase,
					currentCycle: 0,
					secondsLeft: initialDuration,
					countdownValue: 4,
					sessionStartTime: Date.now(),
					elapsedSeconds: 0,
					activeSettings: settings,
					flashPhase: false,
					tickKey: 0,
					sessionId: newSessionId,
				});
			} else {
				set({
					timerState: 'running',
					phase: startPhase,
					currentCycle: 0,
					secondsLeft: initialDuration,
					countdownValue: 0,
					sessionStartTime: Date.now(),
					elapsedSeconds: 0,
					activeSettings: settings,
					flashPhase: false,
					tickKey: 0,
					sessionId: newSessionId,
				});
			}
		},

		pauseTimer: () => set({ timerState: 'paused' }),
		resumeTimer: () => set({ timerState: 'running' }),

		resetTimer: () =>
			set({
				timerState: 'idle',
				phase: 'slow',
				currentCycle: 0,
				secondsLeft: 0,
				countdownValue: 3,
				elapsedSeconds: 0,
				activeSettings: null,
				flashPhase: false,
				tickKey: 0,
			}),

		skipPhase: () => {
			const { phase, activeSettings, tickKey } = get();
			if (!activeSettings) return;

			if (phase === 'slow') {
				set({
					phase: 'fast',
					secondsLeft: activeSettings.fastDuration,
					flashPhase: true,
					tickKey: tickKey + 1,
				});
				setTimeout(() => set({ flashPhase: false }), 500);
			} else {
				set({
					phase: 'slow',
					secondsLeft: activeSettings.slowDuration,
					flashPhase: true,
					tickKey: tickKey + 1,
				});
				setTimeout(() => set({ flashPhase: false }), 500);
			}
		},

		tickCountdown: () => {
			const { countdownValue } = get();
			if (countdownValue <= 1) {
				set({ timerState: 'running', countdownValue: 3, flashPhase: true });
				setTimeout(() => set({ flashPhase: false }), 500);
			} else {
				set({ countdownValue: countdownValue - 1 });
			}
		},

		tickPhase: () => {
			const { secondsLeft, phase, currentCycle, activeSettings, tickKey } =
				get();
			if (!activeSettings) return;

			const newSecs = secondsLeft - 1;

			if (newSecs > 0) {
				set({ secondsLeft: newSecs, tickKey: tickKey + 1 });
				return;
			}

			// Determine cycle order based on settings
			const firstPhase = activeSettings.firstPhase || 'slow';
			const secondPhase = firstPhase === 'fast' ? 'slow' : 'fast';

			// Time is up for the current phase!
			if (phase === firstPhase) {
				// First half of cycle finished. Move to second phase (still the same cycle).
				set({
					phase: secondPhase,
					secondsLeft:
						secondPhase === 'fast'
							? activeSettings.fastDuration
							: activeSettings.slowDuration,
					flashPhase: true,
					tickKey: tickKey + 1,
				});
				setTimeout(() => set({ flashPhase: false }), 500);
			} else {
				// Second half of cycle finished. This completes the full cycle.
				const nextCycle = currentCycle + 1;
				if (nextCycle >= activeSettings.totalCycles) {
					// All cycles completed!
					set({
						timerState: 'done',
						currentCycle: nextCycle,
						secondsLeft: 0,
						tickKey: tickKey + 1,
					});
				} else {
					// Start the next cycle with firstPhase again.
					set({
						phase: firstPhase,
						currentCycle: nextCycle,
						secondsLeft:
							firstPhase === 'fast'
								? activeSettings.fastDuration
								: activeSettings.slowDuration,
						flashPhase: true,
						tickKey: tickKey + 1,
					});
					setTimeout(() => set({ flashPhase: false }), 500);
				}
			}
		},

		completeSession: () => set({ timerState: 'done' }),
		setLockScreen: (v) => set({ lockScreen: v }),
		triggerFlash: () => set({ flashPhase: true }),
		clearFlash: () => set({ flashPhase: false }),
			incrementElapsed: () =>
				set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 })),
		}),
		{
			name: 'iwt_timer_state_v1',
			storage: createJSONStorage(() => localStorage),
			partialize: (state) => ({
				timerState: state.timerState,
				phase: state.phase,
				currentCycle: state.currentCycle,
				secondsLeft: state.secondsLeft,
				countdownValue: state.countdownValue,
				sessionStartTime: state.sessionStartTime,
				elapsedSeconds: state.elapsedSeconds,
				activeSettings: state.activeSettings,
				sessionId: state.sessionId,
			}),
			onRehydrateStorage: () => (state) => {
				if (state && (state.timerState === 'running' || state.timerState === 'countdown')) {
					// Convert running state to paused on reload to respect browser autoplay restrictions
					state.pauseTimer();
				}
			},
		}
	)),
);

// ─── Selectors ──────────────────────────────────────────────────
export const selectTotalDuration = (s: TimerStore): number => {
	if (!s.activeSettings) return 0;
	return (
		(s.activeSettings.fastDuration + s.activeSettings.slowDuration) *
		s.activeSettings.totalCycles
	);
};

export const selectOverallProgress = (s: TimerStore): number => {
	const total = selectTotalDuration(s);
	if (total === 0) return 0;
	return Math.min(s.elapsedSeconds / total, 1);
};

export const selectPhaseDuration = (s: TimerStore): number => {
	if (!s.activeSettings) return 180;
	return s.phase === 'fast'
		? s.activeSettings.fastDuration
		: s.activeSettings.slowDuration;
};

export const selectPhaseProgress = (s: TimerStore): number => {
	const dur = selectPhaseDuration(s);
	if (dur === 0) return 0;
	return Math.min((dur - s.secondsLeft) / dur, 1);
};
