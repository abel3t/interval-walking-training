// Web Audio API synthesizer — no external files required
// Supports: 'chime' | 'beep' | 'voice' | 'silent' themes

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
	if (!audioCtx) audioCtx = new AudioContext();
	if (audioCtx.state === 'suspended') audioCtx.resume();
	return audioCtx;
}

function tone(
	freq: number,
	dur: number,
	type: OscillatorType = 'sine',
	vol = 0.3,
	delay = 0,
	attack = 0.01,
	release = 0.05,
): void {
	try {
		const ctx = getCtx();
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.type = type;
		osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
		gain.gain.setValueAtTime(0, ctx.currentTime + delay);
		gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + delay + attack);
		gain.gain.setValueAtTime(vol, ctx.currentTime + delay + dur - release);
		gain.gain.linearRampToValueAtTime(0, ctx.currentTime + delay + dur);
		osc.start(ctx.currentTime + delay);
		osc.stop(ctx.currentTime + delay + dur + 0.01);
	} catch {
		/* audio blocked */
	}
}

// Chime theme (musical, resonant)
function chimeFast(vol = 0.28) {
	tone(880, 0.12, 'sine', vol, 0);
	tone(1109, 0.18, 'sine', vol * 0.8, 0.13);
	tone(1320, 0.25, 'sine', vol * 0.7, 0.26);
}

function chimeSlow(vol = 0.28) {
	tone(660, 0.25, 'sine', vol, 0);
	tone(523, 0.3, 'sine', vol * 0.8, 0.22);
	tone(392, 0.4, 'sine', vol * 0.6, 0.44);
}

function chimeStart(vol = 0.3) {
	tone(523, 0.1, 'sine', vol, 0);
	tone(659, 0.1, 'sine', vol, 0.12);
	tone(784, 0.1, 'sine', vol, 0.24);
	tone(1047, 0.35, 'sine', vol, 0.36);
}

function chimeDone(vol = 0.3) {
	const notes = [523, 659, 784, 1047, 1319];
	notes.forEach((f, i) =>
		tone(f, 0.28, 'sine', vol * (1 - i * 0.05), i * 0.18),
	);
}

function chimeCountdown(vol = 0.2) {
	tone(1047, 0.07, 'sine', vol, 0);
}

// Beep theme (simple, gym-style)
function beepFast(vol = 0.3) {
	tone(880, 0.08, 'square', vol, 0);
	tone(880, 0.08, 'square', vol, 0.15);
}

function beepSlow(vol = 0.3) {
	tone(523, 0.18, 'square', vol * 0.7, 0);
}

function beepStart(vol = 0.3) {
	tone(660, 0.08, 'square', vol, 0);
	tone(660, 0.08, 'square', vol, 0.15);
	tone(880, 0.25, 'square', vol, 0.3);
}

function beepDone(vol = 0.3) {
	tone(880, 0.1, 'square', vol, 0);
	tone(880, 0.1, 'square', vol, 0.15);
	tone(1100, 0.4, 'square', vol, 0.3);
}

function beepCountdown(vol = 0.2) {
	tone(880, 0.06, 'square', vol, 0);
}

// ─── Public API ──────────────────────────────────────────────────

export type SoundTheme = 'chime' | 'beep' | 'voice' | 'silent';

export function playFastCue(theme: SoundTheme = 'chime'): void {
	if (theme === 'silent') return;
	if (theme === 'beep') {
		beepFast();
		return;
	}
	chimeFast();
}

export function playSlowCue(theme: SoundTheme = 'chime'): void {
	if (theme === 'silent') return;
	if (theme === 'beep') {
		beepSlow();
		return;
	}
	chimeSlow();
}

export function playStartCue(theme: SoundTheme = 'chime'): void {
	if (theme === 'silent') return;
	if (theme === 'beep') {
		beepStart();
		return;
	}
	chimeStart();
}

export function playCompleteCue(theme: SoundTheme = 'chime'): void {
	if (theme === 'silent') return;
	if (theme === 'beep') {
		beepDone();
		return;
	}
	chimeDone();
}

export function playCountdownBeep(theme: SoundTheme = 'chime'): void {
	if (theme === 'silent') return;
	if (theme === 'beep') {
		beepCountdown();
		return;
	}
	chimeCountdown();
}

export function playTickSound(theme: SoundTheme = 'chime'): void {
	if (theme === 'silent') return;
	try {
		const ctx = getCtx();
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = 'sine';
		const t = ctx.currentTime;
		osc.frequency.setValueAtTime(800, t);
		osc.frequency.exponentialRampToValueAtTime(100, t + 0.05);
		gain.gain.setValueAtTime(0, t);
		gain.gain.linearRampToValueAtTime(0.05, t + 0.01);
		gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(t);
		osc.stop(t + 0.06);
	} catch {
		/* ignored */
	}
}

// ─── Speech Synthesis ────────────────────────────────────────────

export function speak(text: string, enabled = true): void {
	if (!enabled || typeof window === 'undefined' || !window.speechSynthesis)
		return;
	try {
		window.speechSynthesis.cancel();
		const u = new SpeechSynthesisUtterance(text);
		u.rate = 0.95;
		u.pitch = 1.0;
		u.volume = 0.9;
		window.speechSynthesis.speak(u);
	} catch {
		/* speech blocked */
	}
}

// ─── Vibration ─────────────────────────────────────────────────

export function vibrate(pattern: number | number[], enabled = true): void {
	if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate)
		return;
	navigator.vibrate(pattern);
}

// ─── Screen Wake Lock ──────────────────────────────────────────

let wakeLock: WakeLockSentinel | null = null;

export async function acquireWakeLock(): Promise<boolean> {
	if (typeof navigator === 'undefined' || !('wakeLock' in navigator))
		return false;
	try {
		wakeLock = await (
			navigator as Navigator & {
				wakeLock: { request: (t: string) => Promise<WakeLockSentinel> };
			}
		).wakeLock.request('screen');
		wakeLock.addEventListener('release', () => {
			wakeLock = null;
		});
		return true;
	} catch {
		return false;
	}
}

export async function releaseWakeLock(): Promise<void> {
	if (wakeLock) {
		try {
			await wakeLock.release();
		} catch {
			/* ignore */
		}
		wakeLock = null;
	}
}

export function isWakeLockActive(): boolean {
	return wakeLock !== null && !wakeLock.released;
}
