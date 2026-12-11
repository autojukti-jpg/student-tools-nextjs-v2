"use client";

import { useEffect } from "react";

/**
 * স্ক্রল করে নিচে নামলে কার্ডগুলো আস্তে ভেসে ওঠে।
 * DOM-এর class/attribute বদলানো হয় না, কিছু আগে থেকে লুকানোও হয় না — তাই
 * কোনো লেখা কখনো অদৃশ্য আটকে থাকে না, React-এর সাথেও সংঘর্ষ হয় না।
 */
export default function ScrollReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;

    const below = new WeakSet<Element>(); // শুরুতে স্ক্রিনের নিচে ছিল
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) {
          if (boundingClientRect.top > 0) below.add(target);
          continue;
        }
        io.unobserve(target);
        if (!below.has(target)) continue;
        target.animate(
          [{ opacity: 0, translate: "0 22px" }, { opacity: 1, translate: "0 0" }],
          { duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        );
      }
    });

    const observeAll = () => {
      document.querySelectorAll("main .glass, main [data-reveal]").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
    };

    observeAll();
    const mo = new MutationObserver(observeAll);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
