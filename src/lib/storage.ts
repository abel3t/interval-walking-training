import { z } from 'zod';

// ─── Schemas ────────────────────────────────────────────────────
export const IWTSettingsSchema = z.object({
	fastDuration: z.number().int().min(30).max(600),
	slowDuration: z.number().int().min(30).max(600),
	totalCycles: z.number().int().min(1).max(10),
	voiceEnabled: z.boolean(),
	beepsEnabled: z.boolean(),
	vibrateEnabled: z.boolean(),
	countInEnabled: z.boolean(),
	soundTheme: z.enum(['chime', 'beep', 'voice', 'silent']),
	fastYoutubeUrl: z.string().url().optional().or(z.literal('')),
	slowYoutubeUrl: z.string().url().optional().or(z.literal('')),
	showVideo: z.boolean(),
	tickSoundEnabled: z.boolean(),
	firstPhase: z.enum(['fast', 'slow']).default('slow'),
});

export const WalkSessionSchema = z.object({
	id: z.string(),
	date: z.string(),
	completedCycles: z.number().int().min(0),
	totalCycles: z.number().int().min(1),
	durationMinutes: z.number().min(0),
	completedAt: z.string(),
});

export const IWTStoreSchema = z.object({
	sessions: z.array(WalkSessionSchema),
	settings: IWTSettingsSchema,
});

// ─── Types ──────────────────────────────────────────────────────
export type IWTSettings = z.infer<typeof IWTSettingsSchema>;
export type WalkSession = z.infer<typeof WalkSessionSchema>;
export type IWTStore = z.infer<typeof IWTStoreSchema>;

// ─── Defaults ───────────────────────────────────────────────────
export const DEFAULT_SETTINGS: IWTSettings = {
	fastDuration: 180,
	slowDuration: 180,
	totalCycles: 5,
	voiceEnabled: true,
	beepsEnabled: true,
	vibrateEnabled: true,
	countInEnabled: true,
	soundTheme: 'chime',
	fastYoutubeUrl: '',
	slowYoutubeUrl: '',
	showVideo: true,
	tickSoundEnabled: false,
	firstPhase: 'slow',
};

const STORAGE_KEY = 'iwt_data_v2';

// ─── Internal helpers ────────────────────────────────────────────
function getStore(): IWTStore {
	if (typeof window === 'undefined')
		return { sessions: [], settings: DEFAULT_SETTINGS };
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return { sessions: [], settings: DEFAULT_SETTINGS };
		const parsed = JSON.parse(raw) as Record<string, unknown>;
		const sessions = z.array(WalkSessionSchema).safeParse(parsed.sessions);
		const settings = IWTSettingsSchema.safeParse({
			...DEFAULT_SETTINGS,
			...(parsed.settings ?? {}),
		});
		const validSessions = sessions.success
			? sessions.data.filter((s) => s.durationMinutes <= 1440)
			: [];
		return {
			sessions: validSessions,
			settings: settings.success ? settings.data : DEFAULT_SETTINGS,
		};
	} catch {
		return { sessions: [], settings: DEFAULT_SETTINGS };
	}
}

function saveStore(store: IWTStore): void {
	if (typeof window === 'undefined') return;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

// ─── Settings ────────────────────────────────────────────────────
export function getSettings(): IWTSettings {
	return getStore().settings;
}

export function saveSettings(raw: unknown): IWTSettings {
	const merged = { ...DEFAULT_SETTINGS, ...(raw as object) };
	const result = IWTSettingsSchema.safeParse(merged);
	const settings = result.success ? result.data : DEFAULT_SETTINGS;
	const store = getStore();
	store.settings = settings;
	saveStore(store);
	return settings;
}

// ─── Sessions ────────────────────────────────────────────────────
export function getSessions(): WalkSession[] {
	return getStore().sessions;
}

export function saveSession(session: WalkSession): void {
	const store = getStore();
	store.sessions = [session, ...store.sessions].slice(0, 365);
	saveStore(store);
}

export function upsertSession(session: WalkSession): void {
	const store = getStore();
	const existingIdx = store.sessions.findIndex((s) => s.id === session.id);
	if (existingIdx !== -1) {
		store.sessions[existingIdx] = session;
	} else {
		store.sessions = [session, ...store.sessions].slice(0, 365);
	}
	saveStore(store);
}

export function clearSessions(): void {
	const store = getStore();
	store.sessions = [];
	saveStore(store);
}

// ─── Stats ───────────────────────────────────────────────────────
export function getTodayDateStr(): string {
	return new Date().toISOString().slice(0, 10);
}

export function getTodaySessions(): WalkSession[] {
	const today = getTodayDateStr();
	return getSessions().filter((s) => s.date === today);
}

export function getTotalMinutes(): number {
	return getSessions().reduce((acc, s) => acc + s.durationMinutes, 0);
}

export function getStreak(): number {
	const sessions = getSessions();
	if (sessions.length === 0) return 0;

	const uniqueDates = [...new Set(sessions.map((s) => s.date))].sort(
		(a, b) => new Date(b).getTime() - new Date(a).getTime(),
	);

	const today = getTodayDateStr();
	const yesterday = new Date();
	yesterday.setDate(yesterday.getDate() - 1);
	const yesterdayStr = yesterday.toISOString().slice(0, 10);

	if (uniqueDates[0] !== today && uniqueDates[0] !== yesterdayStr) return 0;

	let streak = 1;
	for (let i = 1; i < uniqueDates.length; i++) {
		const prev = new Date(uniqueDates[i - 1]);
		const curr = new Date(uniqueDates[i]);
		const diff = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
		if (diff === 1) streak++;
		else break;
	}
	return streak;
}

export function getWeeklyData(
	days = 7,
): { date: string; label: string; count: number; minutes: number }[] {
	const sessions = getSessions();
	return Array.from({ length: days }, (_, i) => {
		const d = new Date();
		d.setDate(d.getDate() - (days - 1 - i));
		const date = d.toISOString().slice(0, 10);
		const label = d.toLocaleDateString('en-US', { weekday: 'short' });
		const daySessions = sessions.filter((s) => s.date === date);
		return {
			date,
			label,
			count: daySessions.length,
			minutes: daySessions.reduce((a, s) => a + s.durationMinutes, 0),
		};
	});
}
