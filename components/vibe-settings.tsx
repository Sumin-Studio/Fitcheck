"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { VibeProfile } from "@/lib/types";

interface VibeSettingsProps {
  open: boolean;
  onClose: () => void;
  profile: VibeProfile;
  onSave: (profile: VibeProfile) => void;
}

const VIBE_PRESETS = [
  "Clean minimal",
  "Grunge-punk",
  "Vintage workwear",
  "Understated luxury",
  "Streetwear archival",
  "Dark avant-garde",
];

export function VibeSettings({
  open,
  onClose,
  profile,
  onSave,
}: VibeSettingsProps) {
  const [description, setDescription] = useState(profile.description);
  const [images, setImages] = useState<string[]>(profile.referenceImages);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDescription(profile.description);
    setImages(profile.referenceImages);
  }, [profile]);

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        setImages((prev) => [...prev.slice(0, 5), result]); // max 6 images
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const handleRemoveImage = useCallback((index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSave = useCallback(() => {
    onSave({ description, referenceImages: images });
    onClose();
  }, [description, images, onSave, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 z-40"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-96 bg-card border-l border-border z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-[var(--font-pixel)] text-[10px] text-foreground tracking-wider">
                VIBE CONFIG
              </h3>
              <button
                onClick={onClose}
                className="font-mono text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                [ESC]
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* Vibe description */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">
                  Target vibe
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your target aesthetic..."
                  className="w-full h-20 bg-background border border-border px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/50 resize-none focus:outline-none focus:border-primary/50"
                />

                {/* Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {VIBE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setDescription(preset)}
                      className={`font-mono text-[10px] px-2 py-1 border transition-colors ${
                        description === preset
                          ? "border-primary text-primary"
                          : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reference images */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">
                  Reference fits ({images.length}/6)
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {images.map((img, i) => (
                    <div
                      key={i}
                      className="relative aspect-square border border-border overflow-hidden group"
                    >
                      <img
                        src={img}
                        alt={`Reference ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={() => handleRemoveImage(i)}
                        className="absolute top-1 right-1 w-5 h-5 bg-black/70 text-foreground text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  {images.length < 6 && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-square border border-dashed border-border flex items-center justify-center hover:border-primary/50 transition-colors"
                    >
                      <span className="font-mono text-lg text-muted-foreground">
                        +
                      </span>
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border">
              <button
                onClick={handleSave}
                className="w-full font-[var(--font-pixel)] text-[10px] text-primary-foreground bg-primary py-3 hover:bg-primary/90 transition-colors"
              >
                SAVE VIBE
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
