"use client";

import { useFileUrl } from "@/hooks/use-file-url";
import { PhotoError, preparePhoto } from "@/lib/photo";
import { Loader2, Trash, Upload, User } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Button } from "./ui/button";

interface ProfilePhotoSelectorProps {
  value: File | string | null | undefined;
  onChange: (value?: File | null) => void;
}

export function ProfilePhotoSelector({
  value: defaultValue,
  onChange,
}: ProfilePhotoSelectorProps) {
  const [value, setValue] = useState<File | string | null | undefined>(
    defaultValue,
  );
  const { url, isObjectUrl } = useFileUrl(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    event.stopPropagation();
    const input = event.target;
    const file = input.files?.[0];
    // Clear it so choosing the same file again still counts as a change.
    input.value = "";
    if (!file) return;
    setError(null);
    setIsPreparing(true);
    try {
      // Scaled down here so a camera photo fits the save request.
      const photo = await preparePhoto(file);
      setValue(photo);
      onChange(photo);
    } catch (err) {
      setError(
        err instanceof PhotoError ? err.message : "Couldn't use this image. Try another one.",
      );
    } finally {
      setIsPreparing(false);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (isPreparing) return;
    if (value) {
      setError(null);
      setValue(undefined);
      onChange(null);
    } else {
      inputRef.current?.click();
    }
  };

  return (
    <>
      <input
        type="file"
        ref={inputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
      />
      <div
        className="relative"
        onClick={() => !isPreparing && inputRef.current?.click()}
      >
        <div className="overflow-hidden rounded-full h-24 w-24">
          {value && url ? (
            <Image
              src={url}
              alt="Profile"
              className="w-24 h-24 rounded-full"
              width={96}
              height={96}
              unoptimized={isObjectUrl}
            />
          ) : (
            <FallbackAvatar />
          )}
        </div>
        <Button
          type="button"
          className="absolute bottom-0 right-0 rounded-full"
          size="icon"
          variant={value ? "destructive" : "default"}
          onClick={handleClick}
          disabled={isPreparing}
          aria-label={isPreparing ? "Preparing photo" : value ? "Remove photo" : "Upload photo"}
        >
          {isPreparing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : value ? (
            <Trash className="w-4 h-4" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 max-w-60 text-center text-xs text-destructive">
          {error}
        </p>
      )}
    </>
  );
}

export function FallbackAvatar() {
  return (
    <div className="flex size-24 items-center justify-center rounded-full bg-muted">
      <User className="size-12 text-muted-foreground" />
    </div>
  );
}
