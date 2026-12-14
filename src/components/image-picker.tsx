"use client";

import { useRef, useState } from "react";

/** Réduit l'image dans le navigateur (720 px max, JPEG) avant l'envoi. */
function resizeImage(file: File, max: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("lecture"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("image"));
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Sélecteur de photo produit : aperçu immédiat, réduction automatique.
 * Transmet au formulaire `imageData` (image encodée) et `removeImage`.
 */
export function ImagePicker({ current }: { current?: string | null }) {
  const [preview, setPreview] = useState<string | null>(current ?? null);
  const [data, setData] = useState("");
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choisissez un fichier image (JPG, PNG ou WebP).");
      return;
    }
    try {
      const dataUrl = await resizeImage(file, 720, 0.82);
      setData(dataUrl);
      setPreview(dataUrl);
      setRemoved(false);
      setError(null);
    } catch {
      setError("Image illisible. Essayez un autre fichier.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="imageData" value={data} />
      <input type="hidden" name="removeImage" value={removed ? "1" : ""} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-line bg-canvas text-center text-[10.5px] leading-tight text-muted hover:border-petrol hover:text-petrol"
        aria-label="Choisir une photo"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Aperçu de la photo" className="h-full w-full object-cover" />
        ) : (
          <span>
            + Photo
            <br />
            (facultatif)
          </span>
        )}
      </button>
      <div className="min-w-0">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          data-testid="image-file"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline btn-sm" onClick={() => inputRef.current?.click()}>
            {preview ? "Changer la photo" : "Choisir une photo"}
          </button>
          {preview ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setPreview(null);
                setData("");
                setRemoved(true);
                if (inputRef.current) inputRef.current.value = "";
              }}
            >
              Retirer
            </button>
          ) : null}
        </div>
        <p className="mt-1 text-[10.5px] leading-snug text-muted">
          Sans photo, un schéma de la forme du profilé est affiché automatiquement.
        </p>
        {error ? <p className="mt-1 text-[10.5px] font-medium text-danger-600">{error}</p> : null}
      </div>
    </div>
  );
}
