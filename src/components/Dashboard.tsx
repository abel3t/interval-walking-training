import { useState, useEffect } from 'react';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from './ui/chart';
import { Bar, BarChart, XAxis } from 'recharts';
import {
	getTodaySessions,
	getTotalMinutes,
	getStreak,
	getWeeklyData,
	getSessions,
	clearSessions,
} from '../lib/storage';
import { formatDuration } from '../lib/utils';
import {
	IconFlame,
	IconCheck,
	IconClock,
	IconCalendar,
	IconChevron,
} from './Icons';

type DashboardProps = {
	refreshKey?: number;
};

const chartConfig = {
	minutes: {
		label: 'Minutes',
		color: '#22c55e',
	},
};

export default function Dashboard({ refreshKey }: DashboardProps) {
	const [stats, setStats] = useState({
		todayCount: 0,
		totalMinutes: 0,
		streak: 0,
		weekSessions: 0,
	});
	const [weekData, setWeekData] = useState<ReturnType<typeof getWeeklyData>>(
		[],
	);
	const [showHistory, setShowHistory] = useState(false);
	const [sessions, setSessions] = useState<ReturnType<typeof getSessions>>([]);

	useEffect(() => {
		const today = getTodaySessions();
		const total = getTotalMinutes();
		const streak = getStreak();
		const week = getWeeklyData(7);

		const oneWeekAgo = new Date();
		oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
		const all = getSessions();
		const weekCount = all.filter(
			(s) => new Date(s.completedAt) >= oneWeekAgo,
		).length;

		setStats({
			todayCount: today.length,
			totalMinutes: total,
			streak,
			weekSessions: weekCount,
		});
		setWeekData(week);
		setSessions(all.slice(0, 10));
	}, [refreshKey]);

	const today = new Date().toISOString().slice(0, 10);
	const todayData = weekData.find((d) => d.date === today);
	const goalMet = (todayData?.count ?? 0) >= 1;
	const maxMinutes = Math.max(...weekData.map((d) => d.minutes), 30);

	const handleClearHistory = () => {
		clearSessions();
		setSessions([]);
		setStats({ todayCount: 0, totalMinutes: 0, streak: 0, weekSessions: 0 });
		setWeekData(getWeeklyData(7));
	};

	return (
		<div className="flex flex-col gap-5 w-full px-5 md:px-0">
			{/* ── Header row ─────────────────────────────────────────── */}
			<div className="flex items-center justify-between">
				<h2 className="text-xs font-semibold text-white/80 uppercase tracking-widest">
					Progress
				</h2>
				{stats.streak > 0 && (
					<div className="flex items-center gap-1.5 bg-amber-500/12 border border-amber-500/20 rounded-full px-2.5 py-1">
						<IconFlame size={14} color="#fbbf24" />
						<span className="text-xs font-bold text-amber-400">
							{stats.streak} day{stats.streak !== 1 ? 's' : ''}
						</span>
					</div>
				)}
			</div>

			{/* ── Stat cards ─────────────────────────────────────────── */}
			<div className="grid grid-cols-3 gap-3">
				<StatCard
					id="stat-today"
					icon={<IconCheck size={14} color="#22c55e" />}
					label="Today"
					value={stats.todayCount.toString()}
					sub="sessions"
					color="#22c55e"
				/>
				<StatCard
					id="stat-total"
					icon={<IconClock size={14} color="#60a5fa" />}
					label="Total"
					value={
						stats.totalMinutes > 0 ? formatDuration(stats.totalMinutes) : '0m'
					}
					color="#60a5fa"
				/>
				<StatCard
					id="stat-week"
					icon={<IconCalendar size={14} color="#a78bfa" />}
					label="Week"
					value={stats.weekSessions.toString()}
					sub="sessions"
					color="#a78bfa"
				/>
			</div>

			{/* ── Daily goal bar ──────────────────────────────────────── */}
			<div className="glass-card p-4 flex flex-col gap-2.5">
				<div className="flex justify-between items-center">
					<span className="text-xs text-white/80 font-medium uppercase tracking-wider">
						Daily Goal
					</span>
					<span
						className={`text-xs font-bold ${goalMet ? 'text-emerald-400' : 'text-white/70'}`}
					>
						{goalMet ? (
							<span className="flex items-center gap-1">
								<IconCheck size={11} color="#34d399" /> Goal met!
							</span>
						) : (
							`${stats.todayCount}/1 session`
						)}
					</span>
				</div>
				<div className="h-1.5 bg-white/6 rounded-full overflow-hidden">
					<div
						className="h-full rounded-full transition-all duration-700"
						style={{
							width: `${Math.min(stats.todayCount * 100, 100)}%`,
							background: goalMet
								? 'linear-gradient(90deg,#22c55e,#4ade80)'
								: 'linear-gradient(90deg,#3b82f6,#60a5fa)',
						}}
					/>
				</div>
			</div>

			{/* ── Weekly bar chart (shadcn) ───────────────────────────── */}
			<div className="glass-card p-4 flex flex-col gap-3">
				<div className="flex justify-between items-center">
					<span className="text-xs text-white/80 font-medium uppercase tracking-wider">
						This Week
					</span>
					<span className="text-xs text-white/70">
						{stats.totalMinutes}m total
					</span>
				</div>

				{weekData.every((d) => d.minutes === 0) ? (
					<div className="flex items-center justify-center h-20 text-white/40 text-sm">
						No sessions yet this week
					</div>
				) : (
					<ChartContainer config={chartConfig} className="h-24 w-full">
						<BarChart
							data={weekData.map((entry) => ({
								...entry,
								fill:
									entry.date === today
										? '#22c55e'
										: entry.minutes > 0
											? 'rgba(34,197,94,0.4)'
											: 'rgba(255,255,255,0.06)',
							}))}
							margin={{ top: 4, right: 0, bottom: 0, left: 0 }}
							barCategoryGap="30%"
						>
							<XAxis
								dataKey="label"
								tick={{
									fill: 'rgba(255,255,255,0.3)',
									fontSize: 10,
									fontWeight: 500,
								}}
								axisLine={false}
								tickLine={false}
							/>
							<ChartTooltip
								content={
									<ChartTooltipContent
										className="bg-[oklch(0.14_0.015_265)] border-white/10 text-white text-xs"
										formatter={(value) => [`${value}m`, 'Walked']}
									/>
								}
								cursor={{ fill: 'rgba(255,255,255,0.04)' }}
							/>
							<Bar dataKey="minutes" radius={[4, 4, 0, 0]} maxBarSize={32} />
						</BarChart>
					</ChartContainer>
				)}
			</div>

			{/* ── Session history ─────────────────────────────────────── */}
			{sessions.length > 0 && (
				<div className="glass-card flex flex-col overflow-hidden">
					<button
						id="btn-toggle-history"
						onClick={() => setShowHistory((v) => !v)}
						className="flex items-center justify-between px-4 py-3.5 hover:bg-white/4 transition-colors duration-150"
					>
						<span className="text-xs font-medium text-white/80 uppercase tracking-wider">
							Recent Sessions
						</span>
						<IconChevron
							direction={showHistory ? 'up' : 'down'}
							color="rgba(255,255,255,0.25)"
						/>
					</button>

					{showHistory && (
						<div className="border-t border-white/6">
							{sessions.map((s, i) => (
								<div
									key={s.id}
									className={`flex items-center justify-between px-4 py-3 ${i < sessions.length - 1 ? 'border-b border-white/4' : ''}`}
								>
									<div className="flex flex-col gap-0.5">
										<span className="text-xs text-white/80 font-medium">
											{new Date(s.completedAt).toLocaleDateString('en-US', {
												weekday: 'short',
												month: 'short',
												day: 'numeric',
											})}
										</span>
										<span className="text-xs text-white/80">
											{s.completedCycles}/{s.totalCycles} cycles
										</span>
									</div>
									<div className="flex items-center gap-2">
										<span className="text-xs font-bold text-white/80 tabular-nums">
											{s.durationMinutes}m
										</span>
										{s.completedCycles >= s.totalCycles && (
											<IconCheck size={12} color="#34d399" />
										)}
									</div>
								</div>
							))}

							<button
								id="btn-clear-history"
								onClick={handleClearHistory}
								className="w-full py-3 text-xs text-white/40 hover:text-red-400 transition-colors duration-150 border-t border-white/4"
							>
								Clear history
							</button>
						</div>
					)}
				</div>
			)}
		</div>
	);
}

// ─── Sub-components ───────────────────────────────────────────────

type StatCardProps = {
	id: string;
	icon: React.ReactNode;
	label: string;
	value: string;
	sub?: string;
	color: string;
};

function StatCard({ id, icon, label, value, sub, color }: StatCardProps) {
	return (
		<div
			id={id}
			className="glass-card p-3.5 flex flex-col gap-1.5 animate-fade-in"
		>
			<div className="flex items-center gap-1.5">
				<span className="shrink-0 opacity-80">{icon}</span>
				<span className="text-[10px] text-white/80 font-semibold uppercase tracking-wider truncate">
					{label}
				</span>
			</div>
			<div className="flex items-end gap-1">
				<span
					className="text-2xl font-extrabold tabular-nums leading-none"
					style={{ color }}
				>
					{value}
				</span>
				{sub && (
					<span className="text-[10px] text-white/70 font-medium mb-0.5">
						{sub}
					</span>
				)}
			</div>
		</div>
	);
}
