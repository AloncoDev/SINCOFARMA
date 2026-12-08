// Só na demonstração: o selo "Tipo de conta" do topo vira um botão que troca de perfil sem sair.
// Os dados fictícios do navegador continuam, então dá para seguir o mesmo atendimento:
// a farmacêutica encaminha, o médico responde, a administração vê os números da rede.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown, Repeat } from "lucide-react";
import { PERFIS_DEMO } from "../services/demoPerfis";
import { useAuth } from "../contexts/auth";
import { DEMO_CONTAS } from "../services/authService";
import { PAPEIS, rotaInicial } from "../services/permissoes";
import { EASE } from "../utils/motion";


export default function DemoProfileSwitcher({ account }) {
  const { user, switchProfile } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const atual = user?.roles?.[0];

  // fecha com clique fora ou Esc
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function escolher(perfil) {
    setOpen(false);
    if (perfil === atual) return;
    const novo = switchProfile(perfil);
    navigate(rotaInicial(novo), { replace: true });
  }

  return (
    <div className="demo-switch" ref={box}>
      <button
        type="button"
        className={`account-chip account-chip--${account.tone} account-chip--button`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Tipo de conta: ${account.label} (demonstração). Trocar de perfil`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="account-chip-icon" aria-hidden="true">
          <account.Icon size={18} strokeWidth={2.2} />
          <i className="account-chip-dot" />
        </span>
        <span className="account-chip-text" aria-hidden="true">
          <small>
            Tipo de conta <b className="account-chip-demo">Demo</b>
          </small>
          <strong>{account.label}</strong>
        </span>
        <ChevronDown className="demo-switch-chev" size={16} aria-hidden="true" style={{ rotate: open ? "180deg" : "0deg" }} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="demo-switch-menu"
            role="menu"
            aria-label="Ver o painel como"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE }}
          >
            <p className="demo-switch-title">
              <Repeat size={14} aria-hidden="true" /> Ver o painel como
            </p>
            {PERFIS_DEMO.map(({ id, Icon, tone, desc }) => (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={id === atual}
                className={`demo-switch-item account-chip--${tone}${id === atual ? " is-current" : ""}`}
                onClick={() => escolher(id)}
              >
                <span className="account-chip-icon" aria-hidden="true">
                  <Icon size={16} strokeWidth={2.2} />
                </span>
                <span className="demo-switch-text">
                  <strong>{PAPEIS[id]}</strong>
                  <small>
                    {DEMO_CONTAS[id].name} · {desc}
                  </small>
                </span>
                {id === atual && <Check size={16} className="demo-switch-check" aria-hidden="true" />}
              </button>
            ))}
            <p className="demo-switch-foot">Os dados fictícios continuam: siga o mesmo atendimento em cada perfil.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
