import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import { ClinicProvider } from "./contexts/ClinicProvider";
import { useAuth } from "./contexts/auth";
import RouteFallback from "./components/RouteFallback";
import { pode, podeRota, rotaInicial } from "./services/permissoes";
import { appPages, loaders } from "./pages/loaders";
import { rememberGuide, pendingGuide } from "./utils/guia";

const Login = lazy(loaders.Login);
const Dashboard = lazy(loaders.Dashboard);
const NovaTriagem = lazy(loaders.NovaTriagem);
const Atendimentos = lazy(loaders.Atendimentos);
const Acompanhamento = lazy(loaders.Acompanhamento);
const AcompanhamentoDetalhe = lazy(loaders.AcompanhamentoDetalhe);
const Encaminhamentos = lazy(loaders.Encaminhamentos);
const Encaminhamento = lazy(loaders.Encaminhamento);
const Guia = lazy(loaders.Guia);
const GuiaCodigo = lazy(loaders.GuiaCodigo);
const UnidadesSaude = lazy(loaders.UnidadesSaude);
const Farmacias = lazy(loaders.Farmacias);
const Relatorios = lazy(loaders.Relatorios);
const SemAcesso = lazy(loaders.SemAcesso);
const Usuarios = lazy(loaders.Usuarios);
const MinhaConta = lazy(loaders.MinhaConta);
const Ficha = lazy(loaders.Ficha);
const Declaracao = lazy(loaders.Declaracao);
const Auditoria = lazy(loaders.Auditoria);
const PedidosLgpd = lazy(loaders.PedidosLgpd);
const Privacidade = lazy(loaders.Privacidade);
const Termos = lazy(loaders.Termos);

/* Depois que o app estiver logado e ocioso, baixa as outras páginas em
   segundo plano para a troca de rota ser instantânea. */
function usePreloadPages(enabled) {
  useEffect(() => {
    if (!enabled) return;
    // só as páginas internas (o login já não é necessário)
    const run = () => appPages.forEach((load) => load());
    const idle = window.requestIdleCallback ?? ((cb) => setTimeout(cb, 1500));
    const handle = idle(run);
    return () => (window.cancelIdleCallback ?? clearTimeout)(handle);
  }, [enabled]);
}

function PrivateRoute({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  // guia aberta pelo QR sem login: volta para ela depois de entrar
  if (!user) rememberGuide(pathname);
  return user ? children : <Navigate to="/login" replace />;
}

/** Tela fora do perfil do usuário: volta para a primeira que ele pode abrir. */
function Permitida({ path, children }) {
  const { user } = useAuth();
  return podeRota(user, path) ? children : <Navigate to={rotaInicial(user)} replace />;
}

/** Destino padrão de quem está logado (depende do perfil). */
function Inicio() {
  const { user } = useAuth();
  return <Navigate to={user ? pendingGuide() ?? rotaInicial(user) : "/login"} replace />;
}

/** O painel em si. Na demonstração dá para trocar de perfil sem sair: a chave pelo papel
 *  recomeça os dados carregados (unidade, listas) para o perfil novo. */
function Painel() {
  const { user } = useAuth();
  return (
    <ClinicProvider key={(user?.roles ?? []).join("+")}>
      <AppLayout />
    </ClinicProvider>
  );
}

/** Quem já está logado não vê a tela de login. */
function PublicOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to={pendingGuide() ?? rotaInicial(user)} replace /> : children;
}

/** Farmacêutico vê os atendimentos da farmácia; a administração, o acompanhamento da rede (sem pacientes). */
function AtendimentosDoPerfil() {
  const { user } = useAuth();
  return pode(user, "ver_atendimentos") ? <Atendimentos /> : <Acompanhamento />;
}

// rota -> página (a permissão de cada uma está em services/permissoes.js)
const PAGINAS = [
  ["/dashboard", <Dashboard />],
  ["/atendimentos", <AtendimentosDoPerfil />],
  // um atendimento acompanhado pela administração
  ["/atendimentos/:id", <AcompanhamentoDetalhe />, "/acompanhamento"],
  ["/nova-triagem", <NovaTriagem />],
  ["/encaminhamentos", <Encaminhamentos />],
  // caso aberto: mesma permissão da lista
  ["/encaminhamentos/:id", <Encaminhamento />, "/encaminhamentos"],
  // guia de encaminhamento para imprimir
  ["/encaminhamentos/:id/guia", <Guia />, "/encaminhamentos"],
  // endereço do QR code da guia
  ["/guia/:code", <GuiaCodigo />, "/encaminhamentos"],
  ["/farmacias", <Farmacias />],
  ["/unidades-saude", <UnidadesSaude />],
  ["/relatorios", <Relatorios />],
  ["/usuarios", <Usuarios />],
  ["/minha-conta", <MinhaConta />],
  ["/auditoria", <Auditoria />],
  ["/privacidade-lgpd", <PedidosLgpd />],
  // rota com parâmetro: a permissão é a de "/ficha"
  ["/ficha/:id", <Ficha />, "/ficha"],
  // Declaração de Serviço Farmacêutico (RDC 44/2009) do atendimento
  ["/ficha/:id/declaracao", <Declaracao />, "/ficha"],
];

export default function App() {
  const { user } = useAuth();
  usePreloadPages(!!user);

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
        {/* política de privacidade: aberta para todos, logado ou não (LGPD, art. 9º) */}
        <Route path="/privacidade" element={<Privacidade />} />
        <Route path="/termos" element={<Termos />} />
        <Route path="/" element={<Inicio />} />
        <Route
          element={
            <PrivateRoute>
              <Painel />
            </PrivateRoute>
          }
        >
          {PAGINAS.map(([path, page, perm = path]) => (
            <Route key={path} path={path} element={<Permitida path={perm}>{page}</Permitida>} />
          ))}
          <Route path="/sem-acesso" element={<SemAcesso />} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}
