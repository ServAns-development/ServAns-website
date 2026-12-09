"use client";

import { useState } from "react";
import { Plus, Tag, X } from "lucide-react";
import { MAX_ROADMAP_TAGS, MAX_TAG_LENGTH } from "@/lib/roadmap";

export function TagInput({
  value,
  onChange,
  suggestions = [],
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
}) {
  const [input, setInput] = useState("");

  function add(raw: string) {
    const tag = raw.trim().replace(/^#/, "").replace(/\s+/g, " ").slice(0, MAX_TAG_LENGTH);
    if (!tag || value.length >= MAX_ROADMAP_TAGS) {
      return;
    }
    if (value.some((entry) => entry.toLowerCase() === tag.toLowerCase())) {
      setInput("");
      return;
    }
    onChange([...value, tag]);
    setInput("");
  }

  const availableSuggestions = suggestions
    .filter((tag) => !value.some((entry) => entry.toLowerCase() === tag.toLowerCase()))
    .slice(0, 10);

  return (
    <div className="rounded-md border border-line/10 bg-ink-900 p-2">
      <div className="flex flex-wrap gap-1.5">
        {value.length === 0 && (
          <span className="px-1 py-1 text-[11px] text-ink-500">No tags yet</span>
        )}
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1.5 rounded border border-line/10 bg-overlay/[0.04] px-2 py-1 text-[11px] text-ink-200"
          >
            <Tag className="h-2.5 w-2.5 text-ink-500" />
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((entry) => entry !== tag))}
              className="text-ink-500 transition-colors hover:text-fg"
              aria-label={`Remove ${tag}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="mt-2 flex items-center gap-1.5 border-t border-line/[0.06] pt-2">
        <Plus className="h-3 w-3 shrink-0 text-ink-500" />
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add(input);
            } else if (event.key === "Backspace" && !input && value.length > 0) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => {
            if (input.trim()) {
              add(input);
            }
          }}
          disabled={value.length >= MAX_ROADMAP_TAGS}
          maxLength={MAX_TAG_LENGTH}
          placeholder={
            value.length >= MAX_ROADMAP_TAGS
              ? `Maximum ${MAX_ROADMAP_TAGS} tags`
              : "Add a tag and press Enter…"
          }
          aria-label="Add a tag"
          className="h-7 min-w-0 flex-1 bg-transparent text-[11px] text-ink-300 placeholder:text-ink-600 focus:outline-none disabled:cursor-not-allowed"
        />
        <span className="font-mono text-[10px] text-ink-600">
          {value.length}/{MAX_ROADMAP_TAGS}
        </span>
      </div>

      {availableSuggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 border-t border-line/[0.06] pt-2">
          {availableSuggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => add(tag)}
              className="rounded-full border border-line/[0.08] bg-overlay/[0.02] px-2 py-0.5 text-[10px] text-ink-400 transition-colors hover:border-line/20 hover:text-fg"
            >
              + {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
