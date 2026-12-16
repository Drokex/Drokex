"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton({ to = "/", label = "Cerrar sesión", className = "secondary-button secondary-button-dark", style }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
    });
    router.push(to);
    router.refresh();
  }

  return (
    <button type="button" onClick={handleLogout} className={className} style={style}>
      {label}
    </button>
  );
}
