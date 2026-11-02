import { registerSW } from "virtual:pwa-register";
import { toast } from "sonner";

const UPDATE_TOAST_ID = "pwa-update";
const IDLE_RECHECK_MS = 1500;
const UPDATE_CHECK_INTERVAL_MS = 15 * 60 * 1000;

let initialized = false;
let refreshing = false;
let updatePending = false;
let idleTimer: ReturnType<typeof setTimeout> | undefined;

function isUserEditing(): boolean {
  const active = document.activeElement;
  if (!active) return false;

  const tag = active.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") {
    return true;
  }

  return active.getAttribute("contenteditable") === "true";
}

function safeReload() {
  if (refreshing) return;
  refreshing = true;
  window.location.reload();
}

function scheduleIdleReload() {
  if (idleTimer) clearTimeout(idleTimer);

  idleTimer = setTimeout(() => {
    if (isUserEditing()) {
      scheduleIdleReload();
      return;
    }

    safeReload();
  }, IDLE_RECHECK_MS);
}

function handleUpdateAvailable() {
  if (!isUserEditing()) {
    safeReload();
    return;
  }

  updatePending = true;

  toast.info("Nova versão disponível!", {
    id: UPDATE_TOAST_ID,
    description:
      "Atualizaremos assim que você terminar de preencher. Você também pode atualizar agora.",
    action: {
      label: "Atualizar",
      onClick: safeReload,
    },
    duration: Infinity,
  });

  scheduleIdleReload();
}

export function initPWA() {
  if (initialized) return;
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  initialized = true;

  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) return;
    handleUpdateAvailable();
  });

  document.addEventListener("focusout", () => {
    if (updatePending) scheduleIdleReload();
  });

  registerSW({
    immediate: true,
    onNeedReload() {
      handleUpdateAvailable();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;

      const checkForUpdate = () => {
        registration.update().catch(() => {});
      };

      setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") checkForUpdate();
      });

      window.addEventListener("focus", checkForUpdate);
      window.addEventListener("online", checkForUpdate);
    },
    onRegisterError(error) {
      console.warn("[PWA] Erro ao registrar Service Worker:", error);
    },
  });
}
