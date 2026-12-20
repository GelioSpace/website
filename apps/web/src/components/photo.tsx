'use client';

import { X } from 'lucide-react';
import Image, { type StaticImageData } from 'next/image';
import { useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

interface PhotoProps {
  src: StaticImageData;
  alt: string;
  closeLabel: string;
  className?: string;
  /** Small, uncropped and as tall as its neighbours, so that several fit in a row. */
  thumbnail?: boolean;
}

/** A photo that opens over the whole screen. The back button closes it, as people expect on a phone. */
export function Photo({ src, alt, closeLabel, className, thumbnail = false }: PhotoProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const hasHistoryEntry = useRef(false);

  useEffect(() => {
    const closeOnBack = () => {
      if (!hasHistoryEntry.current) return;
      hasHistoryEntry.current = false;
      dialog.current?.close();
    };
    window.addEventListener('popstate', closeOnBack);
    return () => {
      window.removeEventListener('popstate', closeOnBack);
    };
  }, []);

  const open = () => {
    dialog.current?.showModal();
    window.history.pushState(null, '');
    hasHistoryEntry.current = true;
  };

  const dropHistoryEntry = () => {
    if (!hasHistoryEntry.current) return;
    hasHistoryEntry.current = false;
    window.history.back();
  };

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={open}
        className={cn('block cursor-zoom-in', thumbnail ? 'h-28 sm:h-40' : 'w-full', className)}
      >
        {thumbnail ? (
          <Image src={src} alt={alt} sizes="20rem" className="h-full w-auto" />
        ) : (
          <Image src={src} alt={alt} className="h-auto w-full" />
        )}
      </button>
      <dialog
        ref={dialog}
        aria-label={alt}
        onClose={dropHistoryEntry}
        onClick={() => dialog.current?.close()}
        className="m-0 size-full max-h-none max-w-none cursor-zoom-out bg-black/90 open:grid open:place-items-center"
      >
        <Image src={src} alt={alt} className="h-auto max-h-dvh w-auto max-w-full" />
        <button
          type="button"
          aria-label={closeLabel}
          className="absolute top-3 right-3 grid size-12 cursor-pointer place-items-center bg-(--charcoal) text-(--sun)"
        >
          <X className="size-6" />
        </button>
      </dialog>
    </>
  );
}
