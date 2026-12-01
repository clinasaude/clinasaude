import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

export type AppRole = "patient" | "professional" | "admin";
type Profile = { id: string; full_name: string; role: AppRole };
type AuthContextValue = {
  session: Session | null; user: User | null; profile: Profile | null; profileError: string | null;
  loading: boolean; configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signUp: (input: { fullName: string; phone?: string; email: string; password: string }) => Promise<boolean>;
  resetPassword: (email: string) => Promise<void>; updatePassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>; refreshProfile: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    setProfileError(null);
    if (!supabase) { setProfile(null); return; }
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) { setProfile(null); return; }
      const { data, error } = await supabase.from("profiles").select("id,full_name,role").eq("id", user.id).maybeSingle();
      if (error) throw error;
      if (!data) {
        setProfile(null);
        setProfileError("Perfil de usuário não encontrado. Solicite suporte à CLINA para regularizar seu cadastro.");
        return;
      }
      if (!["patient", "professional", "admin"].includes(data.role)) {
        setProfile(null);
        setProfileError("O perfil desta conta possui uma função inválida.");
        return;
      }
      setProfile(data as Profile);
    } catch (error) {
      setProfile(null);
      setProfileError(error instanceof Error ? error.message : "Falha ao carregar seu perfil. Tente novamente.");
      throw error;
    }
  }, []);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let alive = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!alive) return;
      setSession(newSession);
      setProfileError(null);
      if (!newSession) { setProfile(null); setLoading(false); return; }
      setLoading(true);
      window.setTimeout(() => {
        void refreshProfile().catch(error => console.error("CLINA profile load failed", error)).finally(() => { if (alive) setLoading(false); });
      }, 0);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      if (alive) setSession(data.session);
      if (!data.session) { if (alive) setLoading(false); }
      else void refreshProfile().catch(error => console.error("CLINA profile load failed", error)).finally(() => { if (alive) setLoading(false); });
    }).catch(error => {
      console.error("CLINA session restore failed", error);
      if (alive) { setProfileError(error instanceof Error ? error.message : "Falha ao restaurar sessão."); setLoading(false); }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, [refreshProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error("Autenticação indisponível.");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);
  const signInWithGoogle = useCallback(async () => {
    if (!supabase) throw new Error("Autenticação indisponível.");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { ...(typeof window !== "undefined" ? { redirectTo: window.location.origin + "/entrar" } : {}), queryParams: { access_type: "offline", prompt: "consent" } } });
    if (error) throw error;
  }, []);
  const signUp = useCallback(async ({ fullName, phone, email, password }: { fullName: string; phone?: string; email: string; password: string }) => {
    if (!supabase) throw new Error("Autenticação indisponível.");
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim(), ...(phone?.trim() ? { phone: phone.trim() } : {}) }, ...(typeof window !== "undefined" ? { emailRedirectTo: window.location.origin + "/entrar" } : {}) } });
    if (error) throw error;
    return Boolean(data.session);
  }, []);
  const resetPassword = useCallback(async (email: string) => {
    if (!supabase) throw new Error("Autenticação indisponível.");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { ...(typeof window !== "undefined" ? { redirectTo: window.location.origin + "/entrar?redefinir=1" } : {}) });
    if (error) throw error;
  }, []);
  const updatePassword = useCallback(async (password: string) => {
    if (!supabase) throw new Error("Autenticação indisponível.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }, []);
  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);
  const value = useMemo<AuthContextValue>(() => ({ session, user: session?.user ?? null, profile, profileError, loading, configured: isSupabaseConfigured, signIn, signInWithGoogle, signUp, resetPassword, updatePassword, signOut, refreshProfile }), [session, profile, profileError, loading, signIn, signInWithGoogle, signUp, resetPassword, updatePassword, signOut, refreshProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error("useAuth must be used within AuthProvider"); return value; }
