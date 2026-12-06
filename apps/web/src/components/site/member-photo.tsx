import Image from "next/image";
import type { TeamMember } from "@/content/team";

/**
 * Photo d'un membre de l'équipe, recadrée dans la forme du parent (rond ou carré arrondi). Le nom
 * est écrit à côté : la photo est décorative pour les lecteurs d'écran.
 */
export function MemberPhoto({
  member,
  sizes,
  className,
}: {
  member: TeamMember;
  /** Largeur affichée, pour que le navigateur choisisse la bonne taille d'image. */
  sizes: string;
  className?: string;
}) {
  return (
    <span className={className} style={{ position: "relative", display: "block", overflow: "hidden" }}>
      <Image
        src={member.photo}
        alt=""
        fill
        sizes={sizes}
        style={{
          objectFit: "cover",
          objectPosition: member.framing.position,
          transform: `scale(${member.framing.zoom})`,
          transformOrigin: member.framing.face,
        }}
      />
    </span>
  );
}
