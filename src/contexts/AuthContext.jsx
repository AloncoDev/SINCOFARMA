import { useCallback, useEffect, useMemo, useState } from "react";
import * as authService from "../services/authService";
import { AuthContext } from "./auth";
import { UNAUTHORIZED_EVENT } from "../services/api";
import { repository } from "../data";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(authService.currentUser);

  // `perfil` só vale na demonstração (farmaceutico, medico ou admin)
  const signIn = useCallback(async (identifier, password, perfil) => {
    setUser(await authService.login(identifier, password, perfil));
  }, []);

  /** Demonstração: troca de perfil sem sair; os dados fictícios do navegador continuam. */
  const switchProfile = useCallback((perfil) => {
    const novo = authService.switchDemoProfile(perfil);
    setUser(novo);
    return novo;
  }, []);

  /** Primeiro acesso (Cognito): define a nova senha a partir do desafio recebido no login. */
  const completeNewPassword = useCallback(async (challenge, newPassword) => {
    setUser(await authService.completeNewPassword(challenge, newPassword));
  }, []);

  /** MFA (app autenticador): conclui o cadastro do app ou responde o código. */
  const finishTotpSetup = useCallback(async (setup, code, trust) => {
    setUser(await authService.finishTotpSetup(setup, code, trust));
  }, []);
  const answerTotp = useCallback(async (challenge, code, trust) => {
    setUser(await authService.answerTotp(challenge, code, trust));
  }, []);

  const signOut = useCallback(() => {
    authService.logout();
    repository.clear();
    setUser(null);
  }, []);

  // 401 vindo da API: encerra a sessão em qualquer tela
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, signOut);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, signOut);
  }, [signOut]);

  const value = useMemo(
    () => ({
      user,
      signIn,
      signOut,
      completeNewPassword,
      startTotpSetup: authService.startTotpSetup,
      finishTotpSetup,
      answerTotp,
      switchProfile,
      mode: authService.AUTH_MODE,
    }),
    [user, signIn, signOut, completeNewPassword, finishTotpSetup, answerTotp, switchProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
