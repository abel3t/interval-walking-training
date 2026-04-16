import { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './ui/sheet';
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
} from './Icons';

type SettingsDrawerProps = {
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
		icon: <IconBell size={15} color="#fbbf24" />,
		label: 'Chime',
		desc: 'Musical tones',
	},
	{
		value: 'beep',
		icon: <IconVibrate size={15} color="#60a5fa" />,
		label: 'Beep',
		desc: 'Gym-style beeps',
	},
	{
		value: 'voice',
		icon: <IconMic size={15} color="#a78bfa" />,
		label: 'Voice',
		desc: 'Voice cues only',
	},
	{
		value: 'silent',
		icon: <IconSilent size={15} color="#6b7280" />,
		label: 'Silent',
		desc: 'No sound',
	},
];

export default function SettingsDrawer({
	open,
	onOpenChange,
}: SettingsDrawerProps) {
	const { settings, updateSettings } = useSettingsStore();
	const [draft, setDraft] = useState<IWTSettings>(settings);
	const [urlError, setUrlError] = useState<{ fast?: string; slow?: string }>(
		{},
	);

	// Sync draft when opened
	useEffect(() => {
		if (open) {
			setDraft(settings);
			setUrlError({});
		}
	}, [open, settings]);

	const totalMin =
		((draft.fastDuration + draft.slowDuration) * draft.totalCycles) / 60;

	const validateAndSetUrl = (
		field: 'fastYoutubeUrl' | 'slowYoutubeUrl',
		value: string,
	) => {
		const key = field === 'fastYoutubeUrl' ? 'fast' : 'slow';
		if (!value) {
			setUrlError((e) => ({ ...e, [key]: undefined }));
			setDraft((d) => ({ ...d, [field]: '' }));
			return;
		}
		const ytPattern =
			/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([^&?/\s]+)/;
		if (
			ytPattern.test(value) ||
			value.startsWith('https://www.youtube.com') ||
			value.startsWith('https://youtu.be')
		) {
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

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="bottom"
				className="rounded-t-3xl border-t border-white/10 bg-[oklch(0.12_0.015_265)] max-h-[90dvh] overflow-y-auto"
				style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
			>
				<SheetHeader className="pb-2">
					<SheetTitle className="text-white text-lg font-bold">
						Session Settings
					</SheetTitle>
					<p className="text-white/60 text-sm">
						Total:{' '}
						<span className="text-white font-semibold">{totalMin} min</span>
					</p>
				</SheetHeader>

				<div className="flex flex-col gap-6 mt-6">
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

					{/* First Phase choice */}
					<Section title="First Phase in Cycle">
						<div className="grid grid-cols-2 gap-3 mt-1">
							<button
								id="btn-drawer-first-phase-slow"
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
								id="btn-drawer-first-phase-fast"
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

					{/* YouTube URLs */}
					<Section
						title="Music Videos (YouTube)"
						icon={<IconMusic size={14} color="#f97316" />}
					>
						<p className="text-xs text-white/50 -mt-1">
							Paste YouTube URLs to play music during each phase. The video
							auto-plays and pauses with the timer.
						</p>
						<UrlInput
							id="input-fast-yt"
							label="Fast walk video"
							labelIcon={<IconBolt size={12} color="#f97316" />}
							placeholder="https://youtube.com/watch?v=..."
							value={draft.fastYoutubeUrl ?? ''}
							error={urlError.fast}
							color="#f97316"
							onChange={(v) => validateAndSetUrl('fastYoutubeUrl', v)}
						/>
						<UrlInput
							id="input-slow-yt"
							label="Slow walk video"
							labelIcon={<IconLeaf size={12} color="#22c55e" />}
							placeholder="https://youtube.com/watch?v=..."
							value={draft.slowYoutubeUrl ?? ''}
							error={urlError.slow}
							color="#22c55e"
							onChange={(v) => validateAndSetUrl('slowYoutubeUrl', v)}
						/>
						<ToggleRow
							id="toggle-show-video"
							label="Show video"
							desc="Hide to play audio only (video stays loaded)"
							checked={draft.showVideo ?? true}
							onChange={(v) => setDraft((d) => ({ ...d, showVideo: v }))}
						/>
					</Section>

					{/* Sound Theme */}
					<Section title="Sound Style">
						<div className="grid grid-cols-2 gap-2">
							{SOUND_THEMES.map((theme) => (
								<button
									key={theme.value}
									id={`sound-theme-${theme.value}`}
									onClick={() =>
										setDraft((d) => ({ ...d, soundTheme: theme.value }))
									}
									className={`flex flex-col gap-1 rounded-xl px-3 py-2.5 text-left border transition-all duration-200 ${
										draft.soundTheme === theme.value
											? 'bg-white/10 border-white/20 text-white'
											: 'bg-white/3 border-white/6 text-white/70 hover:bg-white/6'
									}`}
								>
									<span className="flex items-center gap-1.5">
										{theme.icon}
										<span className="text-sm font-semibold">{theme.label}</span>
									</span>
									<span className="text-xs opacity-60">{theme.desc}</span>
								</button>
							))}
						</div>
					</Section>

					{/* Toggles */}
					<Section title="Options">
						<ToggleRow
							id="toggle-voice"
							label="Voice prompts"
							desc={'"Walk fast!" and "Slow down" spoken aloud'}
							checked={draft.voiceEnabled}
							disabled={draft.soundTheme === 'silent'}
							onChange={(v) => setDraft((d) => ({ ...d, voiceEnabled: v }))}
						/>
						<ToggleRow
							id="toggle-beeps"
							label="Sound cues"
							desc="Chimes or beeps on phase change"
							checked={draft.beepsEnabled}
							disabled={draft.soundTheme === 'silent'}
							onChange={(v) => setDraft((d) => ({ ...d, beepsEnabled: v }))}
						/>
						<ToggleRow
							id="toggle-vibrate"
							label="Vibration"
							desc="Haptic feedback on transitions"
							checked={draft.vibrateEnabled}
							onChange={(v) => setDraft((d) => ({ ...d, vibrateEnabled: v }))}
						/>
						<ToggleRow
							id="toggle-countin"
							label="3-2-1 Count-in"
							desc="Countdown overlay before session starts"
							checked={draft.countInEnabled}
							onChange={(v) => setDraft((d) => ({ ...d, countInEnabled: v }))}
						/>
					</Section>

					{/* Actions */}
					<div className="flex flex-col gap-3 pb-8">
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
							id="btn-reset-settings"
							onClick={() => setDraft(DEFAULT_SETTINGS)}
							className="w-full mt-2 py-2 rounded-xl text-sm text-white/60 hover:text-red-500 transition-all duration-200"
						>
							Reset to defaults
						</button>
					</div>
				</div>
			</SheetContent>
		</Sheet>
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
		<div className="flex flex-col gap-3">
			<h3 className="text-xs font-semibold text-white/50 uppercase tracking-widest flex items-center gap-1.5">
				{icon && <span className="opacity-70">{icon}</span>}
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
		<div className="flex flex-col gap-1.5">
			<div className="flex justify-between items-center">
				<span className="text-sm text-white/80">{label}</span>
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
			className={`flex items-center justify-between gap-4 ${disabled ? 'opacity-40' : ''}`}
		>
			<div className="flex flex-col gap-0.5 flex-1 min-w-0">
				<label
					htmlFor={id}
					className="text-sm text-white/95 font-medium cursor-pointer"
				>
					{label}
				</label>
				<span className="text-xs text-white/50">{desc}</span>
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
				className="text-sm text-white/80 flex items-center gap-1.5"
				style={{ color: value ? color : undefined }}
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
				className={`w-full bg-white/5 border rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-white/40 outline-none transition-all duration-150 ${
					error
						? 'border-red-500/40 focus:border-red-500/60'
						: 'border-white/8 focus:border-white/20'
				}`}
			/>
			{error && <p className="text-xs text-red-400">{error}</p>}
			{value && !error && (
				<p className="text-xs text-white/40">
					Video will play during this phase
				</p>
			)}
		</div>
	);
}

function secToLabel(s: number): string {
	const m = Math.floor(s / 60);
	const sec = s % 60;
	return sec === 0 ? `${m}m` : `${m}m ${sec}s`;
}
