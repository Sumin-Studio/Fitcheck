"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { VibeProfile } from "@/lib/types";

interface VibeSettingsProps {
  open: boolean;
  onClose: () => void;
  profile: VibeProfile;
  onSave: (profile: VibeProfile) => Promise<void>;
}

const MAX_IMAGES_PER_BUCKET = 6;

function ReferenceSection({
  label,
  hint,
  images,
  onUpload,
  onRemove,
  inputRef,
}: {
  label: string;
  hint: string;
  images: string[];
  onUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: (index: number) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <label className="font-mono text-[10px] uppercase tracking-[0.24em] text-foreground/48">
          {label} ({images.length}/{MAX_IMAGES_PER_BUCKET})
        </label>
        <p className="font-mono text-[10px] leading-relaxed text-foreground/40">
          {hint}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {images.map((image, index) => (
          <div
            key={`${label}-${index}`}
            className="group relative aspect-square overflow-hidden border border-white/20 bg-white/6"
          >
            <img
              src={image}
              alt={`${label} reference ${index + 1}`}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[rgba(255,255,255,0.14)]" />
            <button
              onClick={() => onRemove(index)}
              className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center bg-white text-[9px] text-primary opacity-0 transition-opacity group-hover:opacity-100"
            >
              x
            </button>
          </div>
        ))}

        {images.length < MAX_IMAGES_PER_BUCKET && (
          <button
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square items-center justify-center border border-dashed border-white/22 bg-white/4 transition-colors hover:border-white/60 hover:bg-white/8"
          >
            <span className="font-mono text-lg text-foreground/44">+</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={onUpload}
        className="hidden"
      />
    </div>
  );
}

export function VibeSettings({
  open,
  onClose,
  profile,
  onSave,
}: VibeSettingsProps) {
  const [lookImages, setLookImages] = useState(profile.lookReferenceImages);
  const [fitImages, setFitImages] = useState(profile.fitReferenceImages);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const lookInputRef = useRef<HTMLInputElement>(null);
  const fitInputRef = useRef<HTMLInputElement>(null);

  const createUploadHandler = useCallback(
    (setter: React.Dispatch<React.SetStateAction<string[]>>) =>
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files) return;

        Array.from(files).forEach((file) => {
          const reader = new FileReader();
          reader.onload = (loadEvent) => {
            const result = loadEvent.target?.result;
            if (typeof result !== "string") return;

            setter((previous) => {
              if (previous.length >= MAX_IMAGES_PER_BUCKET) {
                return previous;
              }

              return [...previous, result].slice(0, MAX_IMAGES_PER_BUCKET);
            });
          };
          reader.readAsDataURL(file);
        });

        event.target.value = "";
      },
    []
  );

  const handleLookUpload = createUploadHandler(setLookImages);
  const handleFitUpload = createUploadHandler(setFitImages);

  const createRemoveHandler = useCallback(
    (setter: React.Dispatch<React.SetStateAction<string[]>>) =>
      (index: number) => {
        setter((previous) =>
          previous.filter((_, imageIndex) => imageIndex !== index)
        );
      },
    []
  );

  const handleRemoveLook = createRemoveHandler(setLookImages);
  const handleRemoveFit = createRemoveHandler(setFitImages);

  const handleSave = useCallback(async () => {
    try {
      setIsSaving(true);
      setSaveError(null);

      await onSave({
        lookReferenceImages: lookImages,
        fitReferenceImages: fitImages,
        lookBenchmarkProfile: profile.lookBenchmarkProfile,
        fitBenchmarkProfile: profile.fitBenchmarkProfile,
      });
      onClose();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Failed to build the benchmark profiles."
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    fitImages,
    lookImages,
    onClose,
    onSave,
    profile.fitBenchmarkProfile,
    profile.lookBenchmarkProfile,
  ]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-[rgba(3,8,22,0.68)] backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed inset-y-0 right-0 z-50 flex w-96 flex-col border-l border-white/18 bg-[rgba(3,8,22,0.88)] backdrop-blur-md"
          >
            <div className="flex items-center justify-between border-b border-white/18 px-5 py-4">
              <div className="flex flex-col gap-1">
                <div className="inline-block bg-[#0035e8]/70 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.32em] text-white">
                  Look + Fit Config
                </div>
                <p className="font-mono text-[8px] uppercase tracking-[0.24em] text-foreground/36">
                  Upload benchmark references
                </p>
              </div>
              <button
                onClick={onClose}
                className="border border-white/40 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.22em] text-foreground/50 transition-colors hover:border-white/90 hover:text-white"
              >
                ESC
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              <div className="border border-white/20 p-4">
                <p className="font-mono text-[10px] leading-relaxed text-foreground/52">
                  Save new look and fit references to build fresh benchmark
                  profiles from every uploaded image, then restart the scanner
                  flow with the new scoring bias.
                </p>
              </div>

              <ReferenceSection
                label="Look References"
                hint="Photos that define the physical appearance benchmark: face, presence, body line, and overall visual read."
                images={lookImages}
                onUpload={handleLookUpload}
                onRemove={handleRemoveLook}
                inputRef={lookInputRef}
              />

              <ReferenceSection
                label="Fit References"
                hint="Photos that define the styling benchmark: outfit composition, silhouette, layering, and clothing direction."
                images={fitImages}
                onUpload={handleFitUpload}
                onRemove={handleRemoveFit}
                inputRef={fitInputRef}
              />

              {saveError && (
                <div className="border border-primary/40 bg-primary/8 p-3">
                  <p className="font-mono text-[10px] leading-relaxed text-foreground/72">
                    {saveError}
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-white/18 px-5 py-4">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full border border-white/90 bg-white py-2.5 font-mono text-[9px] uppercase tracking-[0.26em] text-primary transition-colors hover:bg-white/90 disabled:cursor-wait disabled:bg-white/70"
              >
                {isSaving ? "Building Profiles..." : "Save + Restart"}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
