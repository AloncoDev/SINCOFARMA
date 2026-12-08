// Perfis da demonstração, na ordem do seletor (tela de entrada e selo do topo do painel).
import { PillBottle, Stethoscope, Building2 } from "lucide-react";

export const PERFIS_DEMO = [
  { id: "farmaceutico", Icon: PillBottle, tone: "green", desc: "Atende, faz a triagem e encaminha" },
  { id: "medico", Icon: Stethoscope, tone: "blue", desc: "Lê a guia e responde o encaminhamento" },
  { id: "admin", Icon: Building2, tone: "purple", desc: "Acompanha a rede, só com números" },
];
