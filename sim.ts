import { create } from "zustand";

type TimerState = "idle" | "running" | "done";
type Phase = "fast" | "slow";

type Store = {
  timerState: TimerState;
  phase: Phase;
  currentCycle: number;
  secondsLeft: number;
  tickPhase: () => void;
};

const activeSettings = { fastDuration: 1, slowDuration: 1, totalCycles: 2 };

const useStore = create<Store>((set, get) => ({
  timerState: "running",
  phase: "fast",
  currentCycle: 0,
  secondsLeft: 1,
  tickPhase: () => {
    const { secondsLeft, phase, currentCycle } = get();

    const newSecs = secondsLeft - 1;

    if (newSecs > 0) {
      set({ secondsLeft: newSecs });
      return;
    }

    if (phase === "fast") {
      set({
        phase: "slow",
        secondsLeft: activeSettings.slowDuration,
      });
    } else {
      const nextCycle = currentCycle + 1;
      if (nextCycle >= activeSettings.totalCycles) {
        set({
          timerState: "done",
          currentCycle: nextCycle,
          secondsLeft: 0,
        });
      } else {
        set({
          phase: "fast",
          currentCycle: nextCycle,
          secondsLeft: activeSettings.fastDuration,
        });
      }
    }
  },
}));

console.log(useStore.getState());
useStore.getState().tickPhase(); // fast 1->0 -> slow
console.log(useStore.getState());
useStore.getState().tickPhase(); // slow 1->0 -> fast, cycle 1
console.log(useStore.getState());
useStore.getState().tickPhase(); // fast 1->0 -> slow
console.log(useStore.getState());
useStore.getState().tickPhase(); // slow 1->0 -> done
console.log(useStore.getState());
