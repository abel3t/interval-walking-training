import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
	IWTSettingsSchema,
	DEFAULT_SETTINGS,
	type IWTSettings,
} from './storage';

type SettingsStore = {
	settings: IWTSettings;
	updateSettings: (partial: Partial<IWTSettings>) => void;
	resetSettings: () => void;
};

export const useSettingsStore = create<SettingsStore>()(
	persist(
		(set, get) => ({
			settings: DEFAULT_SETTINGS,

			updateSettings: (partial) => {
				const merged = { ...DEFAULT_SETTINGS, ...get().settings, ...partial };
				const validated = IWTSettingsSchema.safeParse(merged);
				set({ settings: validated.success ? validated.data : get().settings });
			},

			resetSettings: () => set({ settings: DEFAULT_SETTINGS }),
		}),
		{
			name: 'iwt_settings_v2',
			storage: createJSONStorage(() => localStorage),
			merge: (persisted, current) => {
				const s = (persisted as SettingsStore)?.settings;
				const result = IWTSettingsSchema.safeParse({
					...DEFAULT_SETTINGS,
					...(s ?? {}),
				});
				return {
					...current,
					settings: result.success ? result.data : DEFAULT_SETTINGS,
				};
			},
		},
	),
);
