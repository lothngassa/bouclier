import type { Metadata } from "next";
import { Workbench } from "@/features/analysis/workbench";

export const metadata: Metadata = {
  title: "Analyser un paiement",
  description:
    "Collez la demande de paiement reçue : Bouclier vérifie l'expéditeur, le domaine, le RIB et le message.",
};

export default function AnalyserPage() {
  return <Workbench />;
}
