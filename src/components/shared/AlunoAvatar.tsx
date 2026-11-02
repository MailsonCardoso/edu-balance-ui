import { useState } from "react";
import { ExternalLink, User, ZoomIn } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { imageUrl } from "@/lib/format";
import { cn } from "@/lib/utils";

type AlunoAvatarSize = "sm" | "md" | "lg" | "xl";

const sizeMap: Record<AlunoAvatarSize, string> = {
  sm: "size-8 text-xs",
  md: "size-11 text-sm",
  lg: "size-16 text-xl",
  xl: "size-24 text-3xl",
};

function getInitials(nome: string) {
  return nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function AlunoAvatar({
  foto,
  nome,
  subtitulo,
  className,
  size = "md",
  zoomable = true,
}: {
  foto?: string | null;
  nome: string;
  subtitulo?: string;
  className?: string;
  size?: AlunoAvatarSize;
  zoomable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const iniciais = getInitials(nome);
  const sizeClasses = sizeMap[size];
  const src = foto ? imageUrl(foto) : "";

  if (src && !imgError) {
    const avatarElement = (
      <div
        role={zoomable ? "button" : undefined}
        tabIndex={zoomable ? 0 : undefined}
        className={cn(
          "rounded-full overflow-hidden border border-border bg-muted/30 shrink-0 shadow-sm relative group/avatar select-none",
          sizeClasses,
          zoomable &&
            "cursor-pointer hover:ring-2 hover:ring-primary/40 hover:shadow-md transition-all",
          className,
        )}
        title={zoomable ? `Clique para ampliar a foto de ${nome}` : nome}
        onClick={
          zoomable
            ? (e) => {
                e.stopPropagation();
                e.preventDefault();
                setOpen(true);
              }
            : undefined
        }
        onKeyDown={
          zoomable
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setOpen(true);
                }
              }
            : undefined
        }
      >
        <img
          src={src}
          alt={nome}
          className="size-full object-cover transition-transform duration-200 group-hover/avatar:scale-105"
          onError={() => setImgError(true)}
        />
        {zoomable && size !== "sm" && (
          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center text-white">
            <ZoomIn
              className={cn(
                size === "xl" ? "size-6" : size === "lg" ? "size-5" : "size-4",
                "drop-shadow",
              )}
            />
          </div>
        )}
      </div>
    );

    if (!zoomable) return avatarElement;

    return (
      <>
        {avatarElement}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent
            className="max-w-md overflow-hidden p-5 sm:max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <DialogHeader className="mb-2">
              <DialogTitle className="truncate text-lg font-bold">{nome}</DialogTitle>
              {subtitulo && (
                <DialogDescription className="text-xs text-muted-foreground">
                  {subtitulo}
                </DialogDescription>
              )}
            </DialogHeader>
            <div className="relative flex max-h-[72vh] items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40 p-1 shadow-inner">
              <img
                src={src}
                alt={nome}
                className="mx-auto max-h-[68vh] w-auto max-w-full rounded-lg object-contain shadow-sm"
              />
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-xs text-muted-foreground">
              <span>Foto do aluno</span>
              <a
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                Abrir foto original
                <ExternalLink className="size-3" />
              </a>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <div
      className={cn(
        "rounded-full border border-primary/20 bg-primary/10 text-primary font-bold grid place-items-center shrink-0 select-none shadow-sm",
        sizeClasses,
        className,
      )}
      title={subtitulo}
    >
      {iniciais || <User className="size-1/2 opacity-70" />}
    </div>
  );
}
