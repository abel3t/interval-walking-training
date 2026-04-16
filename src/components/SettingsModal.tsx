import { useState, useEffect } from 'react';
import { Switch } from './ui/switch';
import { Slider } from './ui/slider';
import { useSettingsStore } from '../lib/settingsStore';
import { DEFAULT_SETTINGS, type IWTSettings } from '../lib/storage';
import {
	IconBell,
	IconVibrate,
	IconSilent,
	IconMic,
	IconMusic,
	IconBolt,
	IconLeaf,
	IconSettings,
} from './Icons';

type SettingsModalProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

type SoundTheme = IWTSettings['soundTheme'];

const SOUND_THEMES: {
	value: SoundTheme;
	icon: React.ReactNode;
	label: string;
	desc: string;
}[] = [
	{
		value: 'chime',
		icon: <IconBell size={16} color="#fbbf24" />,
		label: 'Chime',
		desc: 'Musical tones',
	},
	{
		value: 'beep',
		icon: <IconVibrate size={16} color="#60a5fa" />,
		label: 'Beep',
		desc: 'Gym beeps',
	},
	{
		value: 'voice',
		icon: <IconMic size={16} color="#a78bfa" />,
		label: 'Voice',
		desc: 'Voice only',
	},
	{
		value: 'silent',
		icon: <IconSilent size={16} color="#9ca3af" />,
		label: 'Silent',
		desc: 'No sound',
	},
];

export default function SettingsModal({
	open,
	onOpenChange,
}: SettingsModalProps) {
	const { settings, updateSettings } = useSettingsStore();
	const [draft, setDraft] = useState<IWTSettings>(settings);
	const [urlError, setUrlError] = useState<{ fast?: string; slow?: string }>(
		{},
	);
	const [mounted, setMounted] = useState(false);

	// Mount animation
	useEffect(() => {
		if (open) {
			requestAnimationFrame(() => setMounted(true));
			setDraft(settings);
			setUrlError({});
		} else {
			setMounted(false);
		}
	}, [open, settings]);

	// Close on Escape
	useEffect(() => {
		if (!open) return;
		const handler = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onOpenChange(false);
		};
		window.addEventListener('keydown', handler);
		return () => window.removeEventListener('keydown', handler);
	}, [open, onOpenChange]);

	const totalMin =
		((draft.fastDuration + draft.slowDuration) * draft.totalCycles) / 60;

	const validateUrl = (
		field: 'fastYoutubeUrl' | 'slowYoutubeUrl',
		value: string,
	) => {
		const key = field === 'fastYoutubeUrl' ? 'fast' : 'slow';
		if (!value) {
			setUrlError((e) => ({ ...e, [key]: undefined }));
			setDraft((d) => ({ ...d, [field]: '' }));
			return;
		}
		const ok =
			/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)/.test(
				value,
			) ||
			value.startsWith('https://www.youtube.com') ||
			value.startsWith('https://youtu.be');
		if (ok) {
			setUrlError((e) => ({ ...e, [key]: undefined }));
			setDraft((d) => ({ ...d, [field]: value }));
		} else {
			setUrlError((e) => ({ ...e, [key]: 'Paste a valid YouTube URL' }));
		}
	};

	const handleSave = () => {
		updateSettings(draft);
		onOpenChange(false);
	};

	if (!open && !mounted) return null;

	return (
		<>
			{/* Backdrop */}
			<div
				className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm transition-opacity duration-200"
				style={{ opacity: mounted && open ? 1 : 0 }}
				onClick={() => onOpenChange(false)}
			/>

			{/* Dialog */}
			<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 pointer-events-none">
				<div
					className="pointer-events-auto w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto
            rounded-t-3xl sm:rounded-3xl bg-[oklch(0.10_0.02_265)]
            border border-white/10 shadow-2xl
            transition-all duration-300 flex flex-col"
					style={{
						transform:
							mounted && open
								? 'translateY(0) scale(1)'
								: 'translateY(24px) scale(0.97)',
						opacity: mounted && open ? 1 : 0,
					}}
				>
					{/* ── Header ─────────────────────────────────────────── */}
					<div className="sticky top-0 z-10 flex items-center justify-between px-6 pt-5 pb-4 bg-[oklch(0.10_0.02_265)] border-b border-white/8">
						<div className="flex items-center gap-2.5">
							<div className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/8">
								<IconSettings size={14} color="rgba(255,255,255,0.7)" />
							</div>
							<div>
								<h2 className="text-base font-bold text-white">
									Session Settings
								</h2>
								<p className="text-xs text-white/60">{totalMin} min total</p>
							</div>
						</div>
						<button
							id="btn-close-settings"
							onClick={() => onOpenChange(false)}
							className="w-8 h-8 rounded-xl flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all duration-150"
							aria-label="Close settings"
						>
							<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
								<path
									d="M2 2L12 12M12 2L2 12"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
								/>
							</svg>
						</button>
					</div>

					{/* ── Content ──────────────────────────────────────────── */}
					<div
						className="flex flex-col gap-0 divide-y divide-white/6 flex-1 overflow-y-auto"
						style={{
							paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
						}}
					>
						{/* Durations */}
						<Section title="Duration">
							<SettingSlider
								label="Fast walk"
								value={draft.fastDuration}
								min={30}
								max={600}
								step={30}
								color="#f97316"
								format={secToLabel}
								onChange={(v) => setDraft((d) => ({ ...d, fastDuration: v }))}
							/>
							<SettingSlider
								label="Slow walk"
								value={draft.slowDuration}
								min={30}
								max={600}
								step={30}
								color="#22c55e"
								format={secToLabel}
								onChange={(v) => setDraft((d) => ({ ...d, slowDuration: v }))}
							/>
							<SettingSlider
								label="Cycles"
								value={draft.totalCycles}
								min={1}
								max={10}
								step={1}
								color="#a78bfa"
								format={(v) => `${v}×`}
								onChange={(v) => setDraft((d) => ({ ...d, totalCycles: v }))}
							/>
						</Section>

						{/* First Phase */}
						<Section title="First Phase in Cycle">
							<div className="grid grid-cols-2 gap-3 mt-1">
								<button
									id="btn-first-phase-slow"
									onClick={() => setDraft((d) => ({ ...d, firstPhase: 'slow' }))}
									className={`flex items-center justify-center gap-2 rounded-xl py-3 transition-all duration-200 border shadow-sm ${
										draft.firstPhase === 'slow' || !draft.firstPhase
											? 'bg-[#22c55e]/15 border-[#22c55e]/30 text-[#22c55e]'
											: 'bg-white/4 border-white/6 text-white/60 hover:bg-white/8 hover:text-white/80'
									}`}
								>
									<IconLeaf size={16} /> Slow First
								</button>
								<button
									id="btn-first-phase-fast"
									onClick={() => setDraft((d) => ({ ...d, firstPhase: 'fast' }))}
									className={`flex items-center justify-center gap-2 rounded-xl py-3 transition-all duration-200 border shadow-sm ${
										draft.firstPhase === 'fast'
											? 'bg-[#f97316]/15 border-[#f97316]/30 text-[#f97316]'
											: 'bg-white/4 border-white/6 text-white/60 hover:bg-white/8 hover:text-white/80'
									}`}
								>
									<IconBolt size={16} /> Fast First
								</button>
							</div>
						</Section>

						{/* YouTube */}
						<Section
							title="Music Videos"
							icon={<IconMusic size={13} color="#f97316" />}
						>
							<p className="text-xs text-white/60 -mt-1 leading-relaxed">
								Paste YouTube links to play music during each phase. Each video
								remembers its position.
							</p>
							<UrlInput
								id="input-fast-yt"
								labelIcon={<IconBolt size={11} color="#f97316" />}
								label="Fast walk video"
								placeholder="https://youtube.com/watch?v=..."
								value={draft.fastYoutubeUrl ?? ''}
								error={urlError.fast}
								color="#f97316"
								onChange={(v) => validateUrl('fastYoutubeUrl', v)}
							/>
							<UrlInput
								id="input-slow-yt"
								labelIcon={<IconLeaf size={11} color="#22c55e" />}
								label="Slow walk video"
								placeholder="https://youtube.com/watch?v=..."
								value={draft.slowYoutubeUrl ?? ''}
								error={urlError.slow}
								color="#22c55e"
								onChange={(v) => validateUrl('slowYoutubeUrl', v)}
							/>
							<ToggleRow
								id="toggle-show-video"
								label="Show video"
								desc="Hide to play audio only (video stays loaded)"
								checked={draft.showVideo ?? true}
								onChange={(v) => setDraft((d) => ({ ...d, showVideo: v }))}
							/>
						</Section>

						{/* Sound style */}
						<Section title="Sound Style">
							<div className="grid grid-cols-2 gap-2">
								{SOUND_THEMES.map((theme) => (
									<button
										key={theme.value}
										id={`sound-theme-${theme.value}`}
										onClick={() =>
											setDraft((d) => ({ ...d, soundTheme: theme.value }))
										}
										className={`flex items-center gap-2.5 rounded-xl px-3.5 py-3 border transition-all duration-150 text-left ${
											draft.soundTheme === theme.value
												? 'bg-white/12 border-white/25 text-white'
												: 'bg-white/4 border-white/8 text-white/70 hover:bg-white/8 hover:text-white/90'
										}`}
									>
										<span className="shrink-0">{theme.icon}</span>
										<div>
											<p className="text-sm font-semibold leading-tight">
												{theme.label}
											</p>
											<p className="text-[10px] opacity-60 mt-0.5">
												{theme.desc}
											</p>
										</div>
										{draft.soundTheme === theme.value && (
											<span className="ml-auto w-2 h-2 rounded-full bg-white/60 shrink-0" />
										)}
									</button>
								))}
							</div>
						</Section>

						{/* Toggles */}
						<Section title="Options">
							<ToggleRow
								id="toggle-voice"
								label="Voice prompts"
								desc='"Walk fast!" and "Slow down" spoken aloud'
								checked={draft.voiceEnabled}
								disabled={draft.soundTheme === 'silent'}
								onChange={(v) => setDraft((d) => ({ ...d, voiceEnabled: v }))}
							/>
							<ToggleRow
								id="toggle-beeps"
								label="Sound cues"
								desc="Audio chimes or beeps on phase change"
								checked={draft.beepsEnabled}
								disabled={draft.soundTheme === 'silent'}
								onChange={(v) => setDraft((d) => ({ ...d, beepsEnabled: v }))}
							/>
							<ToggleRow
								id="toggle-tick"
								label="Tick sounds"
								desc="Tick tick sound every second"
								checked={draft.tickSoundEnabled}
								disabled={draft.soundTheme === 'silent'}
								onChange={(v) =>
									setDraft((d) => ({ ...d, tickSoundEnabled: v }))
								}
							/>
							<ToggleRow
								id="toggle-vibrate"
								label="Vibration"
								desc="Haptic feedback on phase transitions"
								checked={draft.vibrateEnabled}
								onChange={(v) => setDraft((d) => ({ ...d, vibrateEnabled: v }))}
							/>
							<ToggleRow
								id="toggle-countin"
								label="3-2-1 Count-in"
								desc="Countdown before session starts"
								checked={draft.countInEnabled}
								onChange={(v) => setDraft((d) => ({ ...d, countInEnabled: v }))}
							/>
						</Section>

						{/* Actions */}
						<div className="px-6 py-5 flex flex-col gap-3">
							<div className="flex gap-3">
								<button
									onClick={() => onOpenChange(false)}
									className="flex-1 py-3 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/15 text-white transition-colors"
								>
									Cancel
								</button>
								<button
									onClick={handleSave}
									className="flex-1 py-3 rounded-xl text-sm font-bold bg-[#a78bfa] hover:bg-[#a78bfa]/90 text-black transition-colors shadow-lg shadow-[#a78bfa]/20"
								>
									Save Changes
								</button>
							</div>
							<button
								onClick={() => setDraft(DEFAULT_SETTINGS)}
								className="w-full mt-2 py-2 rounded-xl text-sm text-white/60 hover:text-red-500 transition-all duration-200"
							>
								Reset to defaults
							</button>
						</div>
					</div>
				</div>
			</div>
		</>
	);
}

// ─── Sub-components ──────────────────────────────────────────────

function Section({
	title,
	icon,
	children,
}: {
	title: string;
	icon?: React.ReactNode;
	children: React.ReactNode;
}) {
	return (
		<div className="px-6 py-5 flex flex-col gap-4">
			<h3 className="text-[11px] font-bold text-white/90 uppercase tracking-[0.12em] flex items-center gap-1.5">
				{icon && <span>{icon}</span>}
				{title}
			</h3>
			<div className="flex flex-col gap-4">{children}</div>
		</div>
	);
}

type SettingSliderProps = {
	label: string;
	value: number;
	min: number;
	max: number;
	step: number;
	color: string;
	format: (v: number) => string;
	onChange: (v: number) => void;
};

function SettingSlider({
	label,
	value,
	min,
	max,
	step,
	color,
	format,
	onChange,
}: SettingSliderProps) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex justify-between items-center">
				<span className="text-sm font-medium text-white/95">{label}</span>
				<span className="text-sm font-bold tabular-nums" style={{ color }}>
					{format(value)}
				</span>
			</div>
			<Slider
				min={min}
				max={max}
				step={step}
				value={[value]}
				onValueChange={([v]) => onChange(v)}
				className="w-full"
			/>
		</div>
	);
}

type ToggleRowProps = {
	id: string;
	label: string;
	desc: string;
	checked: boolean;
	disabled?: boolean;
	onChange: (v: boolean) => void;
};

function ToggleRow({
	id,
	label,
	desc,
	checked,
	disabled,
	onChange,
}: ToggleRowProps) {
	return (
		<div
			className={`flex items-center justify-between gap-4 ${disabled ? 'opacity-35' : ''}`}
		>
			<div className="flex-1 min-w-0">
				<label
					htmlFor={id}
					className="text-sm font-medium text-white/90 cursor-pointer block"
				>
					{label}
				</label>
				<p className="text-xs text-white/80 mt-0.5">{desc}</p>
			</div>
			<Switch
				id={id}
				checked={checked}
				onCheckedChange={onChange}
				disabled={disabled}
			/>
		</div>
	);
}

type UrlInputProps = {
	id: string;
	label: string;
	labelIcon?: React.ReactNode;
	placeholder: string;
	value: string;
	error?: string;
	color: string;
	onChange: (v: string) => void;
};

function UrlInput({
	id,
	label,
	labelIcon,
	placeholder,
	value,
	error,
	color,
	onChange,
}: UrlInputProps) {
	return (
		<div className="flex flex-col gap-1.5">
			<label
				htmlFor={id}
				className="flex items-center gap-1.5 text-sm font-medium"
				style={{ color: value ? color : 'rgba(255,255,255,0.6)' }}
			>
				{labelIcon && <span>{labelIcon}</span>}
				{label}
			</label>
			<input
				id={id}
				type="url"
				placeholder={placeholder}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				className={`w-full bg-white/6 border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/60 outline-none transition-all duration-150 ${
					error
						? 'border-red-500/50 focus:border-red-500'
						: 'border-white/10 focus:border-white/30'
				}`}
			/>
			{error && <p className="text-xs text-red-400 font-medium">{error}</p>}
			{value && !error && (
				<p className="text-xs text-white/80">✓ Will play during this phase</p>
			)}
		</div>
	);
}

function secToLabel(s: number): string {
	const m = Math.floor(s / 60);
	const sec = s % 60;
	return sec === 0 ? `${m}m` : `${m}m ${sec}s`;
}
