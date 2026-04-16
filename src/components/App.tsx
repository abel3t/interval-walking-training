import { useState } from 'react';
import IWTTimer from './IWTTimer';
import Dashboard from './Dashboard';
import SettingsModal from './SettingsModal';
import {
	Footprints,
	Settings,
	Zap,
	Leaf,
	Repeat,
	TrendingUp,
} from 'lucide-react';

export default function App() {
	const [refreshKey, setRefreshKey] = useState(0);
	const [settingsOpen, setSettingsOpen] = useState(false);

	const handleSessionComplete = () => setRefreshKey((k) => k + 1);

	const today = new Date().toLocaleDateString('en-US', {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
	});

	return (
		<div
			className="min-h-dvh flex flex-col"
			style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
		>
			{/* ── Header ─────────────────────────────────────────────── */}
			<header className="sticky top-0 z-20 flex items-center justify-between px-5 py-3.5 border-b border-white/5 backdrop-blur-xl bg-black/25">
				<div className="flex items-center gap-2.5">
					<div
						className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-lg"
						style={{
							background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
							boxShadow: '0 4px 14px rgba(34,197,94,0.3)',
						}}
					>
						<Footprints size={20} color="white" />
					</div>
					<div>
						<p className="text-sm font-bold text-white leading-tight tracking-tight">
							IWT
						</p>
						<p className="text-xs text-white/70 leading-none">
							Japanese Interval Walking
						</p>
					</div>
				</div>

				<div className="flex items-center gap-3">
					<p className="text-sm text-white/89 font-medium hidden md:block">
						{today}
					</p>
					<button
						id="btn-open-settings"
						onClick={() => setSettingsOpen(true)}
						className="w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:text-white/90 hover:bg-white/8 transition-all duration-150"
						aria-label="Open settings"
					>
						<Settings size={16} />
					</button>
				</div>
			</header>

			{/* ── Main ───────────────────────────────────────────────── */}
			<main className="flex-1 w-full max-w-5xl mx-auto px-0 md:px-6 lg:px-8">
				<div className="md:grid md:grid-cols-[1fr_1fr] md:gap-8 md:items-start md:pt-8">
					{/* Timer */}
					<div
						className="pt-8 md:pt-0 animate-slide-up"
						style={{ animationDelay: '0.05s' }}
					>
						<IWTTimer onSessionComplete={handleSessionComplete} />
					</div>

					{/* Dashboard + info */}
					<div
						className="flex flex-col gap-6 pt-6 pb-16 md:pt-0 animate-slide-up"
						style={{ animationDelay: '0.12s' }}
					>
						<div className="md:hidden px-5">
							<div className="h-px bg-white/5" />
						</div>

						<Dashboard refreshKey={refreshKey} />

						{/* About IWT */}
						<div className="glass-card p-5 flex flex-col gap-3 mx-5 md:mx-0">
							<h3 className="text-xs font-semibold text-white/70 uppercase tracking-widest">
								About IWT
							</h3>
							<div className="flex flex-col gap-2.5">
								<InfoRow
									icon={<JapanFlag />}
									text="Developed by Prof. Hiroshi Nose, Shinshu University Japan"
								/>
								<InfoRow
									icon={<Zap size={14} color="#f97316" />}
									text="3 min brisk walk (≥70% max HR) raises metabolism"
								/>
								<InfoRow
									icon={<Leaf size={14} color="#22c55e" />}
									text="3 min easy walk (≤40% max HR) recovers heart rate"
								/>
								<InfoRow
									icon={<Repeat size={14} color="#a78bfa" />}
									text="5 cycles = 30 min · Recommended 4× per week"
								/>
								<InfoRow
									icon={<TrendingUp size={14} color="#60a5fa" />}
									text="Proven to improve VO₂max, blood pressure & insulin sensitivity"
								/>
							</div>
						</div>
					</div>
				</div>
			</main>

			<SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
		</div>
	);
}

function JapanFlag() {
	return (
		<svg
			width={16}
			height={16}
			viewBox="0 0 20 20"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			aria-hidden
		>
			<rect width="20" height="20" rx="3" fill="white" />
			<circle cx="10" cy="10" r="4.5" fill="#BC002D" />
		</svg>
	);
}

function InfoRow({ icon, text }: { icon: React.ReactNode; text: string }) {
	return (
		<div className="flex items-start gap-2.5">
			<span className="mt-0.5 shrink-0 opacity-80">{icon}</span>
			<p className="text-xs text-white/80 leading-relaxed">{text}</p>
		</div>
	);
}
