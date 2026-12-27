import { useEffect } from "react";
import { useCartStore } from "@/stores/cartStore";

/** Loads the saved cart after the first render. */
export function useCartSync() {
  useEffect(() => {
    void useCartStore.persist?.rehydrate();
  }, []);
}
