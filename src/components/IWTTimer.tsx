import { useEffect, useRef, useCallback, useState, type CSSProperties } from 'react';
import Confetti from 'react-confetti';
import { createPortal } from 'react-dom';
import {
	useTimerStore,
	selectOverallProgress,
	selectPhaseDuration,
	selectPhaseProgress,
} from '../lib/timerStore';
import { useSettingsStore } from '../lib/settingsStore';
import {
	playFastCue,
	playSlowCue,
	playStartCue,
	playCompleteCue,
	playCountdownBeep,
	playTickSound,
	speak,
	vibrate,
	acquireWakeLock,
	releaseWakeLock,
} from '../lib/audio';
import { upsertSession, getTodayDateStr } from '../lib/storage';
import { formatTime } from '../lib/utils';
import YouTubePlayer, { type YouTubePlayerHandle } from './YouTubePlayer';
import {
	Zap,
	Leaf,
	Check,
	PartyPopper,
	Play,
	Pause,
	Square,
	RotateCcw,
	Lock,
	LockOpen,
} from 'lucide-react';

type IWTTimerProps = {
	onSessionComplete: () => void;
};

const RING_SIZE = 260;
const CX = RING_SIZE / 2;
const R = 108;
const CIRCUMFERENCE = 2 * Math.PI * R;

export default function IWTTimer({ onSessionComplete }: IWTTimerProps) {
	const store = useTimerStore();
	const { settings } = useSettingsStore();

	const {
		timerState,
		phase,
		currentCycle,
		secondsLeft,
		countdownValue,
		flashPhase,
		lockScreen,
		activeSettings,
		tickKey,
		startTimer,
		pauseTimer,
		resumeTimer,
		resetTimer,
		skipPhase,
		tickPhase,
		tickCountdown,
		setLockScreen,
		incrementElapsed,
	} = store;

	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const sessionStartRef = useRef<number>(0);
	const ytPlayerRef = useRef<YouTubePlayerHandle>(null);

	// ── Derived ────────────────────────────────────────────────────
	const overallProgress = selectOverallProgress(store);
	const phaseDuration = selectPhaseDuration(store);
	const phaseProgress = selectPhaseProgress(store);
	const isFast = phase === 'fast';
	const phaseColor = isFast ? '#f97316' : '#22c55e';
	const ringOffset = CIRCUMFERENCE * (1 - phaseProgress);
	const totalCycles = activeSettings?.totalCycles ?? settings.totalCycles;
	const totalSec = activeSettings
		? (activeSettings.fastDuration + activeSettings.slowDuration) *
			activeSettings.totalCycles
		: (settings.fastDuration + settings.slowDuration) * settings.totalCycles;

	const isRunning = timerState === 'running';
	const isPaused = timerState === 'paused';
	const isIdle = timerState === 'idle';
	const isDone = timerState === 'done';
	const isCountdown = timerState === 'countdown';
	const isActive = isRunning || isPaused;

	const [windowSize, setWindowSize] = useState(() => ({
		width: typeof window !== 'undefined' ? window.innerWidth : 800,
		height: typeof window !== 'undefined' ? window.innerHeight : 600,
	}));
	useEffect(() => {
		const onResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
		window.addEventListener('resize', onResize);
		return () => window.removeEventListener('resize', onResize);
	}, []);

	// ── YouTube URLs ───────────────────────────────────────────────
	// Live media settings
	const fastUrl = settings.fastYoutubeUrl ?? '';
	const slowUrl = settings.slowYoutubeUrl ?? '';
	const hasVideo = !!(fastUrl || slowUrl);

	// Volume duck helper: lower video volume during cues, restore after delay
	const playCueWithDuck = useCallback(
		(cueFn: () => void, durationMs = 2500) => {
			ytPlayerRef.current?.duck(20);
			cueFn();
			setTimeout(() => ytPlayerRef.current?.restore(80), durationMs);
		},
		[],
	);

	// ── Phase-aware body background ────────────────────────────────
	useEffect(() => {
		const body = document.body;
		if (isIdle || isDone)
			body.setAttribute('data-phase', isDone ? 'done' : 'idle');
		else body.setAttribute('data-phase', phase);
		return () => body.removeAttribute('data-phase');
	}, [phase, isIdle, isDone]);

	// ── Keyboard shortcuts ─────────────────────────────────────────
	useEffect(() => {
		const handler = (e: KeyboardEvent) => {
			const tag = (e.target as HTMLElement).tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA') return;
			if (lockScreen) return; // Prevent shortcuts when touch is locked
			if (e.key === ' ') {
				e.preventDefault();
				if (isIdle) handleStart();
				else if (isRunning) pauseTimer();
				else if (isPaused) handleResume();
			}
			if (e.key === 'r' || e.key === 'R') handleReset();
			if ((e.key === 'n' || e.key === 'N') && isActive) skipPhase();
		};
		window.addEventListener('keydown', handler);
		return () => window.removeEventListener('keydown', handler);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isIdle, isRunning, isPaused, isActive]);

	// ── Countdown interval ─────────────────────────────────────────
	useEffect(() => {
		if (!isCountdown) return;

		const curInit = useTimerStore.getState();

		// Speak the first number (if <= 3) after a brief delay so it doesn't crash into the "Get ready" speech
		if (settings.voiceEnabled && curInit.countdownValue <= 3) {
			setTimeout(() => speak(String(curInit.countdownValue), true), 600);
		}
		if (settings.beepsEnabled && curInit.countdownValue <= 3) {
			playCueWithDuck(() => playCountdownBeep(settings.soundTheme), 500);
		}

		intervalRef.current = setInterval(() => {
			const cur = useTimerStore.getState();
			if (cur.timerState !== 'countdown') {
				clearInterval(intervalRef.current!);
				return;
			}
			cur.tickCountdown();
			const next = useTimerStore.getState();

			if (
				next.countdownValue <= 3 &&
				next.countdownValue > 0 &&
				next.timerState === 'countdown'
			) {
				if (settings.voiceEnabled) speak(String(next.countdownValue), true);
				if (settings.beepsEnabled) {
					playCueWithDuck(() => playCountdownBeep(settings.soundTheme), 500);
				}
			}

			if (cur.countdownValue <= 1) {
				clearInterval(intervalRef.current!);
				playCueWithDuck(() => {
					if (cur.phase === 'fast') {
						if (settings.beepsEnabled) playFastCue(settings.soundTheme);
						if (settings.voiceEnabled) speak('Walk fast!', true);
					} else {
						if (settings.beepsEnabled) playSlowCue(settings.soundTheme);
						if (settings.voiceEnabled) speak('Walk slow, easy pace.', true);
					}
				});
				vibrate(cur.phase === 'fast' ? [200, 80, 200] : [100], settings.vibrateEnabled);
			}
		}, 1000);

		return () => {
			clearInterval(intervalRef.current!);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isCountdown]);

	// ── Main tick interval ─────────────────────────────────────────
	useEffect(() => {
		if (!isRunning) {
			clearInterval(intervalRef.current!);
			return;
		}

		intervalRef.current = setInterval(() => {
			const cur = useTimerStore.getState();
			if (cur.timerState !== 'running') {
				clearInterval(intervalRef.current!);
				return;
			}

			incrementElapsed();

			if (settings.tickSoundEnabled && cur.secondsLeft > 0) {
				playTickSound(settings.soundTheme);
			}

			if (
				cur.secondsLeft <= 3 &&
				cur.secondsLeft > 0 &&
				settings.beepsEnabled
			) {
				playCueWithDuck(() => playCountdownBeep(settings.soundTheme), 800);
			}

			const prevPhase = cur.phase;
			cur.tickPhase();
			const next = useTimerStore.getState();

			if (next.phase !== prevPhase && next.timerState === 'running') {
				if (next.phase === 'fast') {
					playCueWithDuck(() => {
						if (settings.beepsEnabled) playFastCue(settings.soundTheme);
						if (settings.voiceEnabled) speak('Walk fast!', true);
					});
					vibrate([200, 80, 200], settings.vibrateEnabled);
				} else {
					playCueWithDuck(() => {
						if (settings.beepsEnabled) playSlowCue(settings.soundTheme);
						if (settings.voiceEnabled) speak('Slow down, easy pace.', true);
					});
					vibrate([100], settings.vibrateEnabled);
				}
			}

			// NOTE: 'done' completion save logic moved to separate useEffect
		}, 1000);

		return () => clearInterval(intervalRef.current!);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isRunning]);

	// ── Auto-save progress handler ─────────────────────────────────
	const prevCycleRef = useRef(currentCycle);
	useEffect(() => {
		if (currentCycle > prevCycleRef.current && isRunning) {
			const cur = useTimerStore.getState();
			if (cur.sessionId) {
				const startT = cur.sessionStartTime;
				const elapsed = startT === 0 ? 0 : Math.round((Date.now() - startT) / 1000);
				if (elapsed >= 60) {
					upsertSession({
						id: cur.sessionId,
						date: getTodayDateStr(),
						completedCycles: cur.currentCycle,
						totalCycles: cur.activeSettings?.totalCycles ?? settings.totalCycles,
						durationMinutes: Math.max(Math.round(elapsed / 60), 1),
						completedAt: new Date().toISOString(),
					});
					onSessionComplete();
				}
			}
		}
		prevCycleRef.current = currentCycle;
	}, [currentCycle, isRunning, settings.totalCycles, onSessionComplete]);

	// ── Session completion handler ─────────────────────────────────
	const prevTimerState = useRef(timerState);
	useEffect(() => {
		if (prevTimerState.current !== 'done' && timerState === 'done') {
			clearInterval(intervalRef.current!);
			playCueWithDuck(() => {
				if (settings.beepsEnabled) playCompleteCue(settings.soundTheme);
				if (settings.voiceEnabled) speak('Session complete! Great work.', true);
			}, 4000);
			vibrate([300, 100, 300, 100, 600], settings.vibrateEnabled);
			releaseWakeLock();
			
			// Automatically unlock screen when completed!
			setLockScreen(false);

			const startT = useTimerStore.getState().sessionStartTime;
			const elapsed =
				startT === 0 ? 0 : Math.round((Date.now() - startT) / 1000);
			const cur = useTimerStore.getState();
			upsertSession({
				id: cur.sessionId || crypto.randomUUID(),
				date: getTodayDateStr(),
				completedCycles: cur.currentCycle,
				totalCycles: activeSettings?.totalCycles ?? settings.totalCycles,
				durationMinutes: Math.max(Math.round(elapsed / 60), 1),
				completedAt: new Date().toISOString(),
			});
			onSessionComplete();
		}
		prevTimerState.current = timerState;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [timerState]);

	useEffect(
		() => () => {
			clearInterval(intervalRef.current!);
			releaseWakeLock();
		},
		[],
	);

	// ── Handlers ───────────────────────────────────────────────────
	const handleStart = useCallback(() => {
		// Attempt synchronous playback start to capture user gesture on iOS/Safari
		if (ytPlayerRef.current) ytPlayerRef.current.playSync();

		if (settings.countInEnabled) {
			speak('Get ready.', settings.voiceEnabled);
			vibrate([100], settings.vibrateEnabled);
		} else {
			playCueWithDuck(() => playStartCue(settings.soundTheme));
		}

		startTimer(settings);
		if (lockScreen) acquireWakeLock();
	}, [settings, lockScreen, startTimer, playCueWithDuck]);

	const handleResume = useCallback(() => {
		if (ytPlayerRef.current) ytPlayerRef.current.playSync();
		resumeTimer();
	}, [resumeTimer]);

	const handleReset = useCallback(() => {
		clearInterval(intervalRef.current!);
		const cur = useTimerStore.getState();
		if (cur.timerState === 'running' || cur.timerState === 'paused') {
			const startT = cur.sessionStartTime;
			const elapsed =
				startT === 0 ? 0 : Math.round((Date.now() - startT) / 1000);
			if (elapsed >= 60) {
				upsertSession({
					id: cur.sessionId || crypto.randomUUID(),
					date: getTodayDateStr(),
					completedCycles: cur.currentCycle,
					totalCycles: cur.activeSettings?.totalCycles ?? settings.totalCycles,
					durationMinutes: Math.round(elapsed / 60),
					completedAt: new Date().toISOString(),
				});
				onSessionComplete();
			}
		}
		releaseWakeLock();
		resetTimer();
	}, [resetTimer, settings.totalCycles, onSessionComplete]);

	const handleSkip = useCallback(() => {
		const next = useTimerStore.getState();
		const nextPhase = next.phase === 'fast' ? 'slow' : 'fast';
		playCueWithDuck(() => {
			if (nextPhase === 'fast') {
				if (settings.beepsEnabled) playFastCue(settings.soundTheme);
				if (settings.voiceEnabled) speak('Walk fast!', true);
			} else {
				if (settings.beepsEnabled) playSlowCue(settings.soundTheme);
				if (settings.voiceEnabled) speak('Slow down.', true);
			}
		});
		vibrate([150, 60, 150], settings.vibrateEnabled);
		skipPhase();
	}, [settings, playCueWithDuck, skipPhase]);

	const handleLockToggle = useCallback(
		async (v: boolean) => {
			setLockScreen(v);
			if (v && isRunning) await acquireWakeLock();
			else await releaseWakeLock();
		},
		[isRunning, setLockScreen],
	);

	// ── Display values ─────────────────────────────────────────────
	const elapsed = useTimerStore.getState().elapsedSeconds;
	const elapsedDisplay = formatTime(elapsed);
	const remainDisplay = formatTime(Math.max(totalSec - elapsed, 0));
	const defaultTotalMin = Math.round(totalSec / 60);

	return (
		<div className="flex flex-col items-center gap-5 w-full px-5 max-w-[430px] mx-auto select-none">
			{/* ── Phase ripple overlay ────────────────────────────────── */}
			{flashPhase &&
				typeof document !== 'undefined' &&
				createPortal(
					<div
						className="phase-flash-box"
						style={{ '--ripple-color': phaseColor } as CSSProperties}
					/>,
					document.body,
				)}

			{/* ── 3-2-1 countdown overlay ─────────────────────────────── */}
			{isCountdown &&
				typeof document !== 'undefined' &&
				createPortal(
					<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
						<div key={countdownValue} className="animate-countdown text-center">
							<div
								className="font-black leading-none tabular-nums"
								style={{
									fontSize: 'clamp(120px, 35vw, 200px)',
									color: phaseColor,
									textShadow: `0 0 80px ${phaseColor}70`,
									fontFamily: 'Inter, system-ui, sans-serif',
								}}
							>
								{countdownValue > 3 ? '...' : countdownValue}
							</div>
							<p className="text-white/95 text-sm mt-4 tracking-[0.3em] uppercase font-bold">
								{countdownValue > 3 ? 'Starting soon' : 'Get Ready'}
							</p>
						</div>
					</div>,
					document.body,
				)}

			{/* ── Overall progress bar ────────────────────────────────── */}
			<div className="w-full h-0.5 bg-white/10 rounded-full overflow-hidden">
				<div
					className="h-full rounded-full transition-all duration-1000"
					style={{
						width: `${overallProgress * 100}%`,
						backgroundColor: phaseColor,
					}}
				/>
			</div>

			{/* ── Phase + cycle header ─────────────────────────────────── */}
			<div className="flex items-center justify-between w-full min-h-[28px]">
				{isActive ? (
					<div
						key={phase}
						className={`animate-slide-down flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase ${isFast ? 'phase-pill-fast' : 'phase-pill-slow'}`}
					>
						{isFast ? (
							<Zap size={11} color="#f97316" />
						) : (
							<Leaf size={11} color="#22c55e" />
						)}
						{isFast ? 'Walk FAST' : 'Walk SLOW'}
					</div>
				) : isDone ? (
					<div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-widest uppercase text-emerald-400 bg-emerald-400/15 border border-emerald-400/30">
						<Check size={11} color="#34d399" /> Complete
					</div>
				) : (
					<div className="px-3 py-1 rounded-full text-xs font-semibold tracking-widest uppercase text-white/90 bg-white/10">
						Ready · SLOW phase first
					</div>
				)}

				{(isActive || isDone) && (
					<span className="text-xs text-white/95 font-medium tabular-nums">
						Cycle {isDone ? totalCycles : currentCycle + 1}/{totalCycles}
					</span>
				)}
			</div>

			{/* ── SVG Ring + Timer overlay ────────────────────────────── */}
			<div className="relative flex items-center justify-center w-full">
				{/* Glow */}
				{isActive && (
					<div
						className="absolute w-[220px] h-[220px] rounded-full blur-3xl opacity-15 transition-colors duration-1000 pointer-events-none"
						style={{ backgroundColor: phaseColor }}
					/>
				)}

				{/* Ring SVG — no foreignObject */}
				<svg
					width={RING_SIZE}
					height={RING_SIZE}
					viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
					className={
						isRunning
							? isFast
								? 'animate-breathe-fast'
								: 'animate-breathe-slow'
							: ''
					}
				>
					<circle
						cx={CX}
						cy={CX}
						r={R}
						fill="none"
						stroke="rgba(255,255,255,0.08)"
						strokeWidth="8"
					/>
					{isActive && (
						<circle
							cx={CX}
							cy={CX}
							r={R}
							fill="none"
							strokeWidth="8"
							strokeLinecap="round"
							stroke={phaseColor}
							strokeDasharray={CIRCUMFERENCE}
							strokeDashoffset={ringOffset}
							transform={`rotate(-90 ${CX} ${CX})`}
							style={{
								transition: 'stroke-dashoffset 1s linear, stroke 1s ease',
							}}
						/>
					)}
					{Array.from({ length: totalCycles }).map((_, i) => {
						const angle = (i / totalCycles) * 360 - 90;
						const rad = (angle * Math.PI) / 180;
						const dr = R + 18;
						const x = CX + dr * Math.cos(rad);
						const y = CX + dr * Math.sin(rad);
						const done = i < currentCycle || isDone;
						const current = i === currentCycle && isActive;
						return (
							<circle
								key={i}
								cx={x}
								cy={y}
								r="4"
								fill={
									done
										? '#22c55e'
										: current
											? phaseColor
											: 'rgba(255,255,255,0.22)'
								}
								style={{ transition: 'fill 0.5s ease' }}
								filter={
									done || current
										? `drop-shadow(0 0 4px ${done ? '#22c55e' : phaseColor})`
										: undefined
								}
							/>
						);
					})}
				</svg>

				{/* ── Timer center overlay (HTML) ── */}
				<div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
					{isIdle && (
						<div className="flex flex-col items-center gap-0">
							<span
								className="font-black text-white leading-none"
								style={{
									fontSize: 'clamp(36px, 12vw, 52px)',
									fontFamily: 'Inter, system-ui, sans-serif',
									letterSpacing: '-0.04em',
								}}
							>
								IWT
							</span>
							<span
								className="text-xs text-white/90 font-medium mt-1.5"
								style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
							>
								{defaultTotalMin} min · {totalCycles} cycles
							</span>
						</div>
					)}
					{isDone && (
						<>
							<Confetti
								width={windowSize.width}
								height={windowSize.height}
								recycle={false}
								numberOfPieces={300}
								style={{ position: 'fixed', top: 0, left: 0, zIndex: 9999, pointerEvents: 'none' }}
							/>
							<div className="flex flex-col items-center gap-2 animate-pop-in">
								<div className="h-12 w-12 rounded-full bg-emerald-500/20 flex items-center justify-center mb-1">
									<PartyPopper size={26} className="text-emerald-400" />
								</div>
								<span
									className="text-lg font-black text-white leading-none tracking-tight"
									style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
								>
									{totalCycles} Cycles
								</span>
								<span
									className="text-xs font-bold text-emerald-400 uppercase tracking-widest"
									style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
								>
									Workout Complete
								</span>
							</div>
						</>
					)}
					{isActive && (
						<div className="relative flex flex-col items-center justify-center w-full h-full">
							<span
								className="font-black tabular-nums leading-none absolute transition-all duration-300"
								style={{
									fontSize: 'clamp(44px, 14vw, 64px)',
									letterSpacing: '-0.04em',
									color: '#ffffff',
									fontFamily: 'Inter, system-ui, sans-serif',
									textShadow: isPaused ? 'none' : `0 0 40px ${phaseColor}50`,
								}}
							>
								{formatTime(secondsLeft)}
							</span>
							{isPaused && (
								<span
									className="absolute text-[11px] text-white/95 tracking-[0.25em] uppercase font-bold"
									style={{
										fontFamily: 'Inter, system-ui, sans-serif',
										bottom: '22%',
									}}
								>
									Paused
								</span>
							)}
						</div>
					)}
				</div>
			</div>

			{/* ── Elapsed / remaining ─────────────────────────────────── */}
			{isActive && (
				<div className="animate-fade-in flex items-center justify-between w-full text-xs text-white/90 font-medium tabular-nums px-1">
					<span>Elapsed {elapsedDisplay}</span>
					<span className="text-white/40">·</span>
					<span>Left {remainDisplay}</span>
				</div>
			)}

			{/* ── YouTube player ──────────────────────────────────────── */}
			{/* Always mount to pre-load iframes. Unlocks autoplay on Safari clicking */}
			{hasVideo && (
				<div
					className={isActive ? 'animate-fade-in w-full' : ''}
					style={
						!isActive
							? {
									position: 'absolute',
									top: -9999,
									width: 1,
									height: 1,
									opacity: 0,
									pointerEvents: 'none',
									overflow: 'hidden',
								}
							: undefined
					}
				>
					<YouTubePlayer
						ref={ytPlayerRef}
						fastUrl={fastUrl}
						slowUrl={slowUrl}
						currentPhase={phase}
						playing={isRunning}
						showVideo={settings.showVideo ?? true}
						phaseColor={phaseColor}
					/>
				</div>
			)}

			{/* ── Controls ────────────────────────────────────────────── */}
			{!lockScreen ? (
				<div className="flex flex-col gap-5 w-full">
					<div className="flex items-center gap-3 w-full animate-fade-in">
						{isIdle && (
							<button
								id="btn-start-iwt"
								onClick={handleStart}
								className="flex-1 h-14 rounded-2xl font-bold text-white text-base flex items-center justify-center gap-2.5 transition-all duration-200 hover:scale-[1.02] active:scale-[0.97]"
								style={{
									background: 'linear-gradient(135deg,#22c55e,#16a34a)',
									boxShadow: '0 8px 32px rgba(34,197,94,0.3)',
								}}
							>
								<Play size={18} color="white" /> Start IWT
							</button>
						)}

						{isRunning && (
							<>
								<button
									id="btn-pause"
									onClick={pauseTimer}
									className="flex-1 h-14 rounded-2xl font-bold text-sm bg-white/10 hover:bg-white/15 border border-white/12 text-white flex items-center justify-center gap-2 transition-all duration-150 active:scale-95"
								>
									<Pause size={16} /> Pause
								</button>
								<button
									id="btn-skip"
									onClick={handleSkip}
									className="h-14 px-4 rounded-2xl font-bold text-xs text-white/90 hover:text-white bg-white/6 hover:bg-white/10 border border-white/8 flex items-center gap-1 transition-all duration-150 active:scale-95"
									title="Skip to next phase (N)"
								>
									{isFast ? (
										<Leaf size={13} color="rgba(255,255,255,0.7)" />
									) : (
										<Zap size={13} color="rgba(255,255,255,0.7)" />
									)}
									Skip
								</button>
								<button
									id="btn-stop"
									onClick={handleReset}
									className="h-14 px-4 rounded-2xl font-bold text-sm bg-red-500/12 hover:bg-red-500/20 border border-red-500/20 text-red-400 flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-95"
								>
									<Square size={14} color="#f87171" /> Stop
								</button>
							</>
						)}

						{isPaused && (
							<>
								<button
									id="btn-resume"
									onClick={handleResume}
									className="flex-1 h-14 rounded-2xl font-bold text-base text-white flex items-center justify-center gap-2 transition-all duration-150 hover:opacity-90 active:scale-95"
									style={{
										background: `linear-gradient(135deg, ${phaseColor}, ${isFast ? '#ea6a0a' : '#16a34a'})`,
									}}
								>
									<Play size={18} color="white" /> Resume
								</button>
								<button
									id="btn-skip-paused"
									onClick={handleSkip}
									className="h-14 px-4 rounded-2xl font-bold text-xs text-white/90 hover:text-white bg-white/6 hover:bg-white/10 border border-white/8 flex items-center gap-1 transition-all duration-150 active:scale-95"
								>
									{isFast ? (
										<Leaf size={13} color="rgba(255,255,255,0.7)" />
									) : (
										<Zap size={13} color="rgba(255,255,255,0.7)" />
									)}
									Skip
								</button>
								<button
									id="btn-stop-paused"
									onClick={handleReset}
									className="h-14 px-4 rounded-2xl font-bold text-sm bg-red-500/12 hover:bg-red-500/20 border border-red-500/20 text-red-400 flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-95"
								>
									<Square size={14} color="#f87171" /> Stop
								</button>
							</>
						)}

						{isDone && (
							<button
								id="btn-done-restart"
								onClick={resetTimer}
								className="flex-1 h-14 rounded-2xl font-bold text-base bg-white/10 hover:bg-white/15 border border-white/12 text-white flex items-center justify-center gap-2 transition-all duration-150 active:scale-95"
							>
								<RotateCcw size={16} /> Start Again
							</button>
						)}
					</div>

					{/* ── Lock + hint ─────────────────────────────────────────── */}
					{(isActive || isIdle) && (
						<div className="animate-fade-in flex items-center justify-between w-full px-1">
							<button
								id="btn-lock-screen"
								onClick={() => handleLockToggle(true)}
								className="flex items-center gap-1.5 text-xs font-medium transition-all duration-200 px-3 py-1.5 rounded-full text-white/70 hover:text-white/65 border border-white/10 bg-white/5"
							>
								<Lock size={12} color="rgba(255,255,255,0.5)" />
								Lock touch & screen
							</button>
							<span className="text-[11px] text-white/50 font-mono">
								Space · N · R
							</span>
						</div>
					)}
				</div>
			) : (
				<>
					{/* Placeholder to keep layout from collapsing */}
					<div className="w-full min-h-[96px]" />

					{/* Full-screen invisible touch-blocker */}
					<div className="fixed inset-0 z-[999] flex items-end justify-center pb-[12vh] pointer-events-auto animate-fade-in touch-none">
						{/* Subtle darken so user knows it's locked, but can still see video */}
						<div className="absolute inset-0 bg-black/20" />

						<button
							id="btn-unlock-controls"
							onClick={() => handleLockToggle(false)}
							className="relative z-10 flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white font-bold tracking-widest text-sm transition-all shadow-[0_0_20px_rgba(255,255,255,0.05)] active:scale-95 lock-active backdrop-blur-md"
						>
							<LockOpen size={16} color="currentColor" /> Tap to Unlock
						</button>
					</div>
				</>
			)}
		</div>
	);
}
