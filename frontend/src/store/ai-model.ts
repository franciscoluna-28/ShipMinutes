import { create } from "zustand";
import { persist } from "zustand/middleware";

type ModelState = {
  gateway: string | null;
  model: string | null;
  setPreference: (gateway: string | null, model: string | null) => void;
};

export const useModelStore = create<ModelState>()(
  persist(
    (set) => ({
      gateway: null,
      model: null,
      setPreference: (gateway, model) => {
        const nextGateway = gateway?.trim() || null;
        const nextModel = model?.trim() || null;
        if (!nextGateway || !nextModel) {
          set({ gateway: null, model: null });
          return;
        }
        set({ gateway: nextGateway, model: nextModel });
      },
    }),
    { name: "shipminutes.model" },
  ),
);
