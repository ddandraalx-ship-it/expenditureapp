"use client";

import { useEffect, useState } from "react";

export default function ServiceWorker() {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      setMessage("Browser ini tidak mendukung cache halaman offline.");
      return;
    }

    void navigator.serviceWorker.register("/sw.js").catch((cause: unknown) => {
      console.error(cause);
      setMessage(`Cache offline gagal disiapkan: ${cause instanceof Error ? cause.message : "coba muat ulang."}`);
    });
  }, []);

  return message ? <p role="status" className="px-1 py-2 text-xs text-muted">{message}</p> : null;
}
