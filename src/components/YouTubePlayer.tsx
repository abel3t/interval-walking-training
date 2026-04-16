import {
	useEffect,
	useRef,
	useCallback,
	useState,
	forwardRef,
	useImperativeHandle,
} from 'react';

export type YouTubePlayerHandle = {
	duck: (vol?: number) => void;
	restore: (vol?: number) => void;
	playSync: () => void;
};

type YouTubePlayerProps = {
	fastUrl: string;
	slowUrl: string;
	currentPhase: 'fast' | 'slow';
	playing: boolean;
	showVideo: boolean;
	phaseColor: string;
};

const FAST_PLAYER_ID = 'iwt-fast';
const SLOW_PLAYER_ID = 'iwt-slow';

function extractId(url: string): string | null {
	if (!url) return null;
	const patterns = [
		/(?:youtube\.com\/watch\?v=)([^&?/\s]+)/,
		/(?:youtu\.be\/)([^&?/\s]+)/,
		/(?:youtube\.com\/embed\/)([^&?/\s]+)/,
		/(?:youtube\.com\/shorts\/)([^&?/\s]+)/,
	];
	for (const p of patterns) {
		const m = url.match(p);
		if (m?.[1]) return m[1];
	}
	return null;
}

function buildSrc(videoId: string, playerId: string): string {
	const origin =
		typeof window !== 'undefined'
			? encodeURIComponent(window.location.origin)
			: '';
	return [
		`https://www.youtube.com/embed/${videoId}`,
		`?enablejsapi=1&autoplay=0&rel=0&modestbranding=1&playsinline=1`,
		`&controls=1&origin=${origin}&playerapiid=${playerId}`,
	].join('');
}

function ytCmd(
	iframe: HTMLIFrameElement | null,
	func: string,
	args: any[] = [],
) {
	if (!iframe?.contentWindow) return;
	try {
		iframe.contentWindow.postMessage(
			JSON.stringify({ event: 'command', func, args }),
			'*',
		);
	} catch {}
}

const DEFAULT_VOL = 80;
const CROSSFADE_DURATION = 3000;
const CROSSFADE_STEPS = 15;

const YouTubePlayer = forwardRef<YouTubePlayerHandle, YouTubePlayerProps>(
	({ fastUrl, slowUrl, currentPhase, playing, showVideo, phaseColor }, ref) => {
		const fastId = extractId(fastUrl);
		const slowId = extractId(slowUrl);
		const fastRef = useRef<HTMLIFrameElement>(null);
		const slowRef = useRef<HTMLIFrameElement>(null);
		const crossfadeInterval = useRef<ReturnType<typeof setInterval> | null>(
			null,
		);
		const [transitioning, setTransitioning] = useState(false);
		// Track whether we've ever started playing (for first-play fade-in)
		const hasPlayedRef = useRef(false);
		// Track the previous phase to detect real phase switches
		const prevPhaseRef = useRef(currentPhase);

		useImperativeHandle(ref, () => ({
			duck: (vol = 25) => {
				ytCmd(fastRef.current, 'setVolume', [vol]);
				ytCmd(slowRef.current, 'setVolume', [vol]);
			},
			restore: (vol = DEFAULT_VOL) => {
				ytCmd(fastRef.current, 'setVolume', [vol]);
				ytCmd(slowRef.current, 'setVolume', [vol]);
			},
			playSync: () => {
				// Unlock ONLY the active phase's iframe inside the user-gesture event.
				// The inactive one will be unlocked when its phase starts naturally.
				const activeRef = currentPhase === 'fast' ? fastRef : slowRef;
				ytCmd(activeRef.current, 'setVolume', [0]);
				ytCmd(activeRef.current, 'playVideo');
				// Immediately pause it again — controlVideos will handle actual playback
				// after the 3-2-1 countdown via the playing prop.
				ytCmd(activeRef.current, 'pauseVideo');
			},
		}));

		const stopCrossfade = useCallback(() => {
			if (crossfadeInterval.current) {
				clearInterval(crossfadeInterval.current);
				crossfadeInterval.current = null;
			}
		}, []);

		// Called when playing starts/resumes with the SAME phase (no crossfade)
		const fadeInActive = useCallback(() => {
			const active =
				currentPhase === 'fast' ? fastRef.current : slowRef.current;
			const inactive =
				currentPhase === 'fast' ? slowRef.current : fastRef.current;

			ytCmd(inactive, 'setVolume', [0]);
			ytCmd(inactive, 'pauseVideo');
			ytCmd(active, 'setVolume', [0]);
			ytCmd(active, 'playVideo');

			let step = 0;
			crossfadeInterval.current = setInterval(() => {
				step++;
				ytCmd(active, 'setVolume', [
					Math.round((step / CROSSFADE_STEPS) * DEFAULT_VOL),
				]);
				if (step >= CROSSFADE_STEPS) stopCrossfade();
			}, CROSSFADE_DURATION / CROSSFADE_STEPS);
		}, [currentPhase, stopCrossfade]);

		// Called on actual phase switch: fade out old FIRST, then fade in new
		const crossfadePhase = useCallback(() => {
			const active =
				currentPhase === 'fast' ? fastRef.current : slowRef.current;
			const inactive =
				currentPhase === 'fast' ? slowRef.current : fastRef.current;

			// Step 1: Fade out the inactive video quickly over 1 second
			let outStep = 0;
			const FADE_OUT_STEPS = 10;
			const FADE_OUT_TIME = 1000;

			crossfadeInterval.current = setInterval(() => {
				outStep++;
				const progress = outStep / FADE_OUT_STEPS;
				ytCmd(inactive, 'setVolume', [
					Math.round((1 - progress) * DEFAULT_VOL),
				]);

				if (outStep >= FADE_OUT_STEPS) {
					stopCrossfade();
					ytCmd(inactive, 'pauseVideo');

					// Step 2: Now that old video is fully quiet and paused, start the new one
					ytCmd(active, 'setVolume', [0]);
					ytCmd(active, 'playVideo');

					let inStep = 0;
					crossfadeInterval.current = setInterval(() => {
						inStep++;
						const inProgress = inStep / CROSSFADE_STEPS;
						ytCmd(active, 'setVolume', [Math.round(inProgress * DEFAULT_VOL)]);
						if (inStep >= CROSSFADE_STEPS) stopCrossfade();
					}, CROSSFADE_DURATION / CROSSFADE_STEPS);
				}
			}, FADE_OUT_TIME / FADE_OUT_STEPS);
		}, [currentPhase, stopCrossfade]);

		// Main control effect — responds to playing and currentPhase changes
		useEffect(() => {
			const isNewPhase = prevPhaseRef.current !== currentPhase;

			if (!playing) {
				// Pause everything; clean up any in-progress fade
				stopCrossfade();
				ytCmd(fastRef.current, 'pauseVideo');
				ytCmd(slowRef.current, 'pauseVideo');
				// Don't update prevPhaseRef here — phase might change while paused
				return;
			}

			stopCrossfade();

			if (isNewPhase) {
				// Real phase switch: animate the visual transition, then crossfade audio
				setTransitioning(true);
				const visualTimer = setTimeout(() => {
					prevPhaseRef.current = currentPhase;
					setTransitioning(false);
					crossfadePhase();
				}, 200);
				return () => clearTimeout(visualTimer);
			} else {
				// Same phase — either first play or resume
				if (!hasPlayedRef.current) {
					hasPlayedRef.current = true;
				}
				fadeInActive();
			}

			// Update prevPhase only for same-phase starts
			prevPhaseRef.current = currentPhase;
		}, [playing, currentPhase, fadeInActive, crossfadePhase, stopCrossfade]);

		// Cleanup on unmount
		useEffect(() => () => stopCrossfade(), [stopCrossfade]);

		const hasAny = fastId || slowId;
		if (!hasAny) return null;

		return (
			<div className="w-full relative">
				{/* ── Video Container ────── */}
				<div
					className={`w-full overflow-hidden rounded-2xl relative ${!showVideo ? 'opacity-0 pointer-events-none absolute w-px h-px -top-[9999px]' : ''}`}
					style={
						showVideo
							? {
									aspectRatio: '16/9',
									border: `1px solid ${phaseColor}25`,
									transform: transitioning ? 'scale(0.94)' : 'scale(1)',
									opacity: transitioning ? 0 : 1,
									transition:
										'transform 220ms cubic-bezier(0.4,0,0.2,1), opacity 220ms ease',
								}
							: undefined
					}
				>
					{fastId && (
						<iframe
							ref={fastRef}
							src={buildSrc(fastId, FAST_PLAYER_ID)}
							title="Fast walk music"
							allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
							allowFullScreen
							className="absolute inset-0 w-full h-full border-0 transition-opacity duration-300"
							style={{
								opacity: currentPhase === 'fast' ? 1 : 0,
								pointerEvents: currentPhase === 'fast' ? 'auto' : 'none',
							}}
						/>
					)}
					{slowId && (
						<iframe
							ref={slowRef}
							src={buildSrc(slowId, SLOW_PLAYER_ID)}
							title="Slow walk music"
							allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
							allowFullScreen
							className="absolute inset-0 w-full h-full border-0 transition-opacity duration-300"
							style={{
								opacity: currentPhase === 'slow' ? 1 : 0,
								pointerEvents: currentPhase === 'slow' ? 'auto' : 'none',
							}}
						/>
					)}
					{/* Placeholder when no video set for current phase */}
					{((currentPhase === 'fast' && !fastId) ||
						(currentPhase === 'slow' && !slowId)) && (
						<div className="absolute inset-0 flex items-center justify-center bg-white/5">
							<p className="text-xs text-white/70">
								No video for {currentPhase} phase
							</p>
						</div>
					)}
				</div>

				{/* ── Audio-only status pill ──────────────────────────── */}
				{!showVideo && (
					<div className="flex flex-col items-center justify-center gap-3 py-6">
						{/* Animated Wave Visualizer */}
						<div className="flex items-center justify-center gap-[3px] h-6">
							{[0, 1, 2, 3, 4].map((i) => (
								<div
									key={i}
									className={`w-1.5 rounded-full ${playing ? 'animate-audio-wave' : ''}`}
									style={{
										backgroundColor: phaseColor,
										height: '100%',
										animationDelay: `${i * -0.15}s`,
										opacity: playing ? 0.9 : 0.3,
										transition: 'opacity 0.3s ease',
									}}
								/>
							))}
						</div>

						<span
							className="text-[13px] font-bold uppercase tracking-widest mt-1"
							style={{ color: phaseColor, opacity: 0.9 }}
						>
							{currentPhase === 'fast' ? 'Fast Walk' : 'Slow Walk'} Radio
						</span>
					</div>
				)}
			</div>
		);
	},
);

YouTubePlayer.displayName = 'YouTubePlayer';
export default YouTubePlayer;
