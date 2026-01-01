"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import toast from "react-hot-toast";
import TipTapEditor from "../CorporateTraining/components/TipTapEditor"; 
import { AdminCard, AdminInput, AdminTextarea } from "@/app/dashboard/AllPages/CorporateTraining/components/AdminUI";

export default function TermsAndConditionsPage() {
  const [isSaving, setIsSaving] = useState(false);

  // -----------------------------
  // Local UI state (smooth typing)
  // -----------------------------
  const [title, setTitle] = useState("");
  const [content, setContent] = useState(""); // Tiptap HTML

  // -----------------------------
  // Memoized initial values (PREVENTS glitch)
  // -----------------------------
  const memoTitle = useMemo(() => title, [title]);
  const memoContent = useMemo(() => content, [content]);

  // -----------------------------
  // Save Handler
  // -----------------------------
  const handleSubmit = async () => {
    if (isSaving) return;

    setIsSaving(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      const payload = {
        title: memoTitle,
        content: memoContent,
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/terms-and-conditions`, {
        method: "POST",
        credentials: "include", // Send HTTP-only cookies automatically
        headers,
        body: JSON.stringify(payload),
      });

      // Read the response as text first and attempt to parse JSON. If the
      // server returned HTML (for example an error page or redirect), parsing
      // will fail; capture that and show a helpful error instead of throwing
      // a syntax error.
      const text = await res.text();
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }

      if (!res.ok) {
        // Try to extract a message from parsed JSON, otherwise show raw text
        const p = parsed as Record<string, unknown> | null;
        let msgFromP: string | undefined;
        if (p) {
          if (typeof p["message"] === "string") {
            msgFromP = p["message"] as string;
          } else if (typeof p["error"] === "string") {
            msgFromP = p["error"] as string;
          }
        }
        const msg = msgFromP ?? text ?? `Status ${res.status}`;
        toast.error(String(msg));
        throw new Error(String(msg));
      }

      // success
      const data = (parsed as { data?: Record<string, unknown> } | null) ?? {};
      toast.success("Saved Successfully!");
      if (data && typeof data === "object" && "data" in data) {
        const rec = (data as { data?: Record<string, unknown> }).data;
        setTitle(typeof rec?.["title"] === "string" ? (rec!["title"] as string) : "");
        setContent(typeof rec?.["content"] === "string" ? (rec!["content"] as string) : "");
      }
    } catch (e) {
      console.error(e);
      toast.error("Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  // -----------------------------
  // Fetch on Mount
  // -----------------------------
  useEffect(() => {
    (async () => {
      try {
        const headers: Record<string, string> = {
          Accept: "application/json",
        };

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/terms-and-conditions`, {
          credentials: "include", // Send HTTP-only cookies automatically
          headers,
          cache: "no-store",
        });

        const text = await res.text();
        let parsed: unknown = null;
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = null;
        }

        if (!res.ok) {
          const p = parsed as Record<string, unknown> | null;
          let msgFromP: string | undefined;
          if (p) {
            if (typeof p["message"] === "string") {
              msgFromP = p["message"] as string;
            } else if (typeof p["error"] === "string") {
              msgFromP = p["error"] as string;
            }
          }
          const msg = msgFromP ?? text;
          console.debug("Failed to load terms: ", msg);
          return;
        }

        const record = (parsed as { data?: Record<string, unknown> } | null)?.data ?? null;
        if (record) {
          setTitle(typeof record["title"] === "string" ? (record["title"] as string) : "");
          setContent(typeof record["content"] === "string" ? (record["content"] as string) : "");
        }
      } catch (err) {
        console.error("Failed to load terms", err);
      }
    })();
  }, []);

  // -----------------------------
  // Render
  // -----------------------------
  return (
    <main className="mx-auto p-6">
      <div className="bg-white rounded-2xl shadow-md p-6 space-y-10 border border-gray-100">
        <h1 className="text-3xl font-semibold">Terms & Conditions</h1>

        <AdminCard title="Terms & Conditions Editor">
          <AdminInput
            label="Page Title"
            value={memoTitle}
            onChange={setTitle}
          />

          <div className="space-y-2">
            <label className="text-gray-600 font-semibold">Content</label>
            <TipTapEditor value={memoContent} onChange={setContent} />
          </div>
        </AdminCard>

        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={isSaving}
            className="px-6 py-3 bg-[#1A3F66] hover:bg-blue-800 text-white rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? "Saving..." : "Submit"}
          </button>
        </div>
      </div>
    </main>
  );
}
