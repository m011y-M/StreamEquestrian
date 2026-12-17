"use client";
import { useEffect, useState } from "react";
import { toggleDisciplineFollow, type CommunityActionResult } from "@/app/community/actions";

// Saved only in this browser. Nothing is sent to a server.
export function read(list: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(list) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch { return []; }
}

export default function Toggle({ list, id, on, off, initialActive = false }: { list: "saved" | "following"; id: string; on: string; off: string; initialActive?: boolean }) {
  const [active, setActive] = useState(initialActive);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (list === "saved") setActive(read(list).includes(id));
  }, [list, id]);
  useEffect(() => {
    if (list === "following") setActive(initialActive);
  }, [initialActive, list]);
  async function flip() {
    if (list === "following") {
      const result = await toggleDisciplineFollow(id) as CommunityActionResult;
      setMessage(result.message);
      if (result.ok) setActive(!active);
      return;
    }
    const rest = read(list).filter((x) => x !== id);
    try {
      localStorage.setItem(list, JSON.stringify(active ? rest : [...rest, id]));
      setActive(!active);
    } catch { alert("Your browser is blocking saving."); }
  }
  return (
    <>
      <button type="button" className="toggle" aria-pressed={active} onClick={flip}>{active ? on : off}</button>
      {message && <span role="status">{message}</span>}
    </>
  );
}
