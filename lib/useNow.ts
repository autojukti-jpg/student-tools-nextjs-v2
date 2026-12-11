import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  const t = setInterval(onChange, 30_000);
  return () => clearInterval(t);
};
const getNow = () => Math.floor(Date.now() / 60_000) * 60_000;
const getServerNow = () => 0;

/**
 * এখনকার সময় (মিনিট পর্যন্ত)। সার্ভারে আর প্রথম রেন্ডারে 0 — static সাইট কয়েকদিন
 * আগে build হলেও যেন ভুল "আর X দিন বাকি" বা hydration error না হয়।
 */
export const useNow = () => useSyncExternalStore(subscribe, getNow, getServerNow);
