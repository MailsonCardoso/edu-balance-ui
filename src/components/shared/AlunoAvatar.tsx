import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { imageUrl } from "@/lib/format";
import { cn } from "@/lib/utils";

type AlunoAvatarSize = "sm" | "md" | "lg" | "xl";

const sizeMap: Record<AlunoAvatarSize, string> = {
  sm: "size-9 text-xs",
  md: "size-11 text-sm",
  lg: "size-14 text-base",
  xl: "size-20 text-2xl",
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
  size = "md",
  className,
}: {
  foto?: string | null;
  nome: string;
  subtitulo?: string;
  size?: AlunoAvatarSize;
  className?: string;
}) {
  const src = foto ? imageUrl(foto) : "";

  return (
    <Avatar
      className={cn(sizeMap[size], "border border-border shadow-sm", className)}
      title={subtitulo}
    >
      {src && <AvatarImage src={src} alt={nome} className="object-cover" />}
      <AvatarFallback className="bg-primary/10 font-bold text-primary">
        {getInitials(nome) || "?"}
      </AvatarFallback>
    </Avatar>
  );
}
