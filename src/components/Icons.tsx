/**
 * Icon aliases — all standard icons are re-exported from lucide-react.
 * Custom figures (Walker, Japan flag) remain as inline SVGs.
 */

export {
	Zap as IconBolt,
	Leaf as IconLeaf,
	Play as IconPlay,
	Pause as IconPause,
	Square as IconStop,
	RotateCcw as IconReset,
	Lock as IconLock,
	LockOpen as IconUnlock,
	Check as IconCheck,
	PartyPopper as IconCelebration,
	Flame as IconFlame,
	Clock as IconClock,
	Calendar as IconCalendar,
	TrendingUp as IconTrend,
	Settings as IconSettings,
	Music as IconMusic,
	Bell as IconBell,
	Vibrate as IconVibrate,
	VolumeX as IconSilent,
	Mic as IconMic,
	Repeat as IconRepeat,
} from 'lucide-react';

import { ChevronUp, ChevronDown } from 'lucide-react';

// Chevron with direction prop (not a native lucide prop)
type ChevronProps = {
	direction?: 'up' | 'down';
	size?: number;
	color?: string;
	className?: string;
};

export function IconChevron({
	direction = 'down',
	size = 14,
	color = 'currentColor',
	className = '',
}: ChevronProps) {
	return direction === 'up' ? (
		<ChevronUp size={size} color={color} className={className} aria-hidden />
	) : (
		<ChevronDown size={size} color={color} className={className} aria-hidden />
	);
}

// ─── Custom figures (no lucide equivalent) ────────────────────────
type IconProps = { size?: number; color?: string; className?: string };

export function IconWalker({
	size = 28,
	color = 'currentColor',
	className = '',
}: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 28 28"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className}
			aria-hidden
		>
			<circle cx="16" cy="4" r="2.5" fill={color} />
			<path
				d="M16 6.5 L14 13 L10 17 M16 6.5 L18 13 L22 16"
				stroke={color}
				strokeWidth="2.2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M14 9 L10 12 M18 9 L22 12"
				stroke={color}
				strokeWidth="1.8"
				strokeLinecap="round"
				opacity="0.7"
			/>
			<path
				d="M14 13 L11 20 L9 24 M14 13 L17 19 L20 23"
				stroke={color}
				strokeWidth="2.2"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}

export function IconJapan({ size = 20, className = '' }: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 20 20"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className}
			aria-hidden
		>
			<rect width="20" height="20" rx="3" fill="white" />
			<circle cx="10" cy="10" r="4.5" fill="#BC002D" />
		</svg>
	);
}

export function IconRunning({
	size = 36,
	color = 'currentColor',
	className = '',
}: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 36 36"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className}
			aria-hidden
		>
			<circle cx="22" cy="5" r="3" fill={color} />
			<path
				d="M22 8L19 15L14 19"
				stroke={color}
				strokeWidth="2.5"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M20 11L25 9"
				stroke={color}
				strokeWidth="2"
				strokeLinecap="round"
				opacity="0.8"
			/>
			<path
				d="M20 13L15 11"
				stroke={color}
				strokeWidth="2"
				strokeLinecap="round"
				opacity="0.8"
			/>
			<path
				d="M19 15L15 22L12 28"
				stroke={color}
				strokeWidth="2.5"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M19 15L24 22L27 26"
				stroke={color}
				strokeWidth="2.5"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M8 18L4 18M9 22L6 22M11 26L8 26"
				stroke={color}
				strokeWidth="1.5"
				strokeLinecap="round"
				opacity="0.4"
			/>
		</svg>
	);
}

export function IconStrolling({
	size = 36,
	color = 'currentColor',
	className = '',
}: IconProps) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 36 36"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={className}
			aria-hidden
		>
			<circle cx="18" cy="5" r="3" fill={color} />
			<path
				d="M18 8L18 17"
				stroke={color}
				strokeWidth="2.5"
				strokeLinecap="round"
			/>
			<path
				d="M18 11L23 14"
				stroke={color}
				strokeWidth="2"
				strokeLinecap="round"
				opacity="0.7"
			/>
			<path
				d="M18 11L13 13"
				stroke={color}
				strokeWidth="2"
				strokeLinecap="round"
				opacity="0.7"
			/>
			<path
				d="M18 17L14 24L12 30"
				stroke={color}
				strokeWidth="2.5"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<path
				d="M18 17L22 24L24 30"
				stroke={color}
				strokeWidth="2.5"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
}
