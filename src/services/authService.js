// Login do painel. Com Cognito configurado (VITE_COGNITO_REGION e
// VITE_COGNITO_CLIENT_ID), autentica de verdade; sem ele, roda o modo
// demonstração com a senha fixa abaixo (nunca em produção).
import * as cognito from "./cognito";
import * as session from "./session";
import * as device from "./device";

export const AUTH_MODE = cognito.COGNITO_ENABLED ? "cognito" : "demo";
export { AuthError } from "./cognito";

const DEMO_PASSWORD = "12345678";
const DEMO_USER_KEY = "user";
// Contas da demonstração: uma por perfil, as mesmas pessoas que aparecem nos dados fictícios
// (mockRepository). Na tela de entrada a pessoa escolhe o perfil, e dentro do painel pode trocar
// sem sair (os dados do navegador continuam, então dá para seguir um atendimento de ponta a ponta:
// a farmacêutica encaminha, o médico responde, a administração vê os números).
// VITE_DEMO_PERFIL (medico, admin) muda o perfil já escolhido, para os testes de ponta a ponta.
export const DEMO_CONTAS = {
  farmaceutico: { name: "Dra. Ana Souza", crf: "CRF-DF 4192", onDuty: true, roles: ["farmaceutico"], unit: "demo" },
  medico: { name: "Dr. Paulo Lima", crf: null, roles: ["medico"], unit: null, healthUnit: "ubs-1-asa-sul" },
  admin: { name: "Gestor Sincofarma", crf: null, roles: ["admin"], unit: null },
};
export const DEMO_PERFIL_PADRAO = DEMO_CONTAS[import.meta.env.VITE_DEMO_PERFIL] ? import.meta.env.VITE_DEMO_PERFIL : "farmaceutico";

function saveDemoUser(perfil) {
  const user = { ...(DEMO_CONTAS[perfil] ?? DEMO_CONTAS[DEMO_PERFIL_PADRAO]) };
  localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user));
  localStorage.setItem("token", "demo");
  return user;
}

export async function login(identifier, password, perfil = DEMO_PERFIL_PADRAO) {
  if (AUTH_MODE === "cognito") {
    const tokens = await cognito.initiateAuth(identifier, password);
    return session.start(tokens);
  }
  await new Promise((r) => setTimeout(r, 600));
  if (password !== DEMO_PASSWORD) throw new Error("Credenciais inválidas.");
  return saveDemoUser(perfil);
}

/** Só na demonstração: troca de perfil sem sair (os dados do navegador ficam). */
export function switchDemoProfile(perfil) {
  if (AUTH_MODE !== "demo") throw new Error("A troca de perfil existe só na demonstração.");
  if (!DEMO_CONTAS[perfil]) throw new Error(`Perfil desconhecido: ${perfil}`);
  return saveDemoUser(perfil);
}

/** Primeiro acesso no Cognito: define a senha definitiva e entra. */
export async function completeNewPassword(challenge, newPassword) {
  const tokens = await cognito.completeNewPassword(challenge, newPassword);
  return session.start(tokens);
}

/** MFA obrigatório, primeiro login: segredo para o app autenticador. */
export const startTotpSetup = (challenge) => cognito.startTotpSetup(challenge);

/** Confere o primeiro código do app autenticador e entra. */
export async function finishTotpSetup(setup, code, trust = false) {
  const tokens = await cognito.finishTotpSetup(setup, code, trust);
  return session.start(tokens);
}

/** Login com MFA: código de 6 dígitos do app autenticador. */
export async function answerTotp(challenge, code, trust = false) {
  const tokens = await cognito.answerTotp(challenge, code, trust);
  return session.start(tokens);
}

export function currentUser() {
  if (AUTH_MODE === "cognito") return session.storedUser();
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_USER_KEY));
    if (!saved || typeof saved !== "object" || typeof saved.name !== "string") return null;
    // a conta vem sempre da tabela acima (perfil salvo pelo nome do papel): nada de papel inventado no navegador
    const perfil = Object.keys(DEMO_CONTAS).find((p) => saved.roles?.[0] === p) ?? DEMO_PERFIL_PADRAO;
    return { ...DEMO_CONTAS[perfil] };
  } catch {
    return null;
  }
}

export function logout() {
  if (AUTH_MODE === "cognito") session.end();
  ["token", DEMO_USER_KEY].forEach((k) => localStorage.removeItem(k));
}

export const getAccessToken = () => (AUTH_MODE === "cognito" ? session.getAccessToken() : Promise.resolve(null));

/* ---------- Minha conta (Cognito com o token da própria pessoa) ---------- */

const DEMO_BLOCK = () => Promise.reject(new Error("Indisponível na demonstração."));

async function withToken(fn) {
  const token = await session.getAccessToken();
  if (!token) throw new Error("Sessão expirada. Entre novamente.");
  return fn(token);
}

export const account = {
  details: () => (AUTH_MODE === "cognito" ? withToken(cognito.getUser) : Promise.resolve({ email: "ana@exemplo.com.br" })),
  changePassword: (previous, proposed) =>
    AUTH_MODE === "cognito" ? withToken((t) => cognito.changePassword(t, previous, proposed)) : DEMO_BLOCK(),
  startTotpChange: () => (AUTH_MODE === "cognito" ? withToken(cognito.startTotpChange) : DEMO_BLOCK()),
  finishTotpChange: (code) => (AUTH_MODE === "cognito" ? withToken((t) => cognito.finishTotpChange(t, code)) : DEMO_BLOCK()),
  /** Encerra em todos os aparelhos; depois disso esta aba também sai. */
  // também deixa de confiar neste computador (o código volta a ser pedido)
  signOutEverywhere: () =>
    AUTH_MODE === "cognito" ? withToken(cognito.globalSignOut).then(device.forgetAll) : Promise.resolve(),
  forgotPassword: (identifier) => (AUTH_MODE === "cognito" ? cognito.forgotPassword(identifier) : DEMO_BLOCK()),
  confirmForgotPassword: (identifier, code, password) =>
    AUTH_MODE === "cognito" ? cognito.confirmForgotPassword(identifier, code, password) : DEMO_BLOCK(),
};
