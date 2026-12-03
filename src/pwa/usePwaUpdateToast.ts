import { registerSW } from "virtual:pwa-register";
import { useEffect } from "react";
import { toastService } from "@/services/toastService";

// Register once per page: Strict Mode runs effects twice in development,
// which registered twice and showed every toast twice.
let isRegistered = false;

export function usePwaUpdateToast() {
  useEffect(() => {
    if (isRegistered) return;
    isRegistered = true;
    const updateServiceWorker = registerSW({
      onNeedRefresh() {
        toastService.info({
          title: "New version available",
          description: "Update Followoo now to use the latest improvements.",
          duration: Number.POSITIVE_INFINITY,
          action: {
            label: "Update now",
            onClick: () => updateServiceWorker(true),
          },
        });
      },
      onOfflineReady() {
        toastService.success({
          title: "Followoo is ready offline",
          description: "The app can now open faster on this device.",
        });
      },
    });
  }, []);
}
