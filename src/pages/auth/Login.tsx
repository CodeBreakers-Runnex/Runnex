import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Loader2 } from "lucide-react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { motion } from "framer-motion";
import { FcGoogle } from "react-icons/fc";
import { toast } from "sonner";

import { auth } from "@/config/firebase";
import { useAuth } from "@/hooks/useAuth";
import { getFirebaseAuthErrorMessage } from "@/lib/firebaseAuthErrors";
import { authItemVariants, loginContainerVariants } from "@/lib/authMotion";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import { cn } from "@/lib/utils";
import { loginComGooglePopup } from "@/services/auth";
import ForgotPasswordModal from "@/components/auth/ForgotPasswordModal";
import AuthField from "@/components/auth/AuthField";
import AuthBackground from "@/components/auth/AuthBackground";

import logo from "@/assets/LogoNova-login.png";

type LoginFieldId = "login-email" | "login-password";

export default function Login() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);

  // Campos vazios no último envio: ficam em vermelho e tremem (mesmo
  // comportamento do cadastro). O vermelho some quando o campo é preenchido.
  const [missingFields, setMissingFields] = useState<LoginFieldId[]>([]);
  const [shakeRound, setShakeRound] = useState(0);
  const isMissing = (id: LoginFieldId, value: string) => missingFields.includes(id) && !value.trim();

  // Quem já está logado vai direto para o feed.
  useEffect(() => {
    if (!authLoading && user) {
      navigate("/feed", { replace: true });
    }
  }, [authLoading, user, navigate]);

  // Roda um login (email/senha ou Google) com o mesmo tratamento de
  // carregando, sucesso e erro.
  async function runLogin(signIn: () => Promise<unknown>, successMessage: string, logLabel: string) {
    try {
      setLoading(true);
      await signIn();
      toast.success(successMessage);
      navigate("/feed", { replace: true });
    } catch (error: unknown) {
      console.error(logLabel, error);
      toast.error(getFirebaseAuthErrorMessage(error, "login"));
    } finally {
      setLoading(false);
    }
  }

  function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const empty = [
      !email.trim() && "login-email",
      !senha && "login-password",
    ].filter(Boolean) as LoginFieldId[];
    if (empty.length > 0) {
      setMissingFields(empty);
      setShakeRound((round) => round + 1);
      document.getElementById(empty[0])?.focus();
      return;
    }
    setMissingFields([]);

    void runLogin(() => signInWithEmailAndPassword(auth, email, senha), "Login realizado com sucesso!", "Erro completo no login:");
  }

  const handleGoogleLogin = () =>
    runLogin(loginComGooglePopup, "Login com Google realizado!", "Erro completo Google:");

  if (authLoading) {
    return (
      <div className="h-[100svh] flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
          <p className="text-muted-foreground text-sm">Verificando login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100svh] flex items-center justify-center bg-background px-4 py-3 overflow-hidden relative">
      <AuthBackground />

      <motion.div variants={loginContainerVariants} initial="hidden" animate="visible" className="relative z-10 w-full max-w-[390px]">
        <motion.div variants={authItemVariants} className={cn(GLASS_CARD_CLASS, "p-5 sm:p-8 shadow-2xl")}>
          <motion.div variants={authItemVariants} className="flex flex-col items-center mb-5">
            <motion.img
              src={logo}
              alt="Logo Runnex"
              className="w-24 h-24 sm:w-32 sm:h-32 object-contain mb-3 drop-shadow-2xl"
              whileHover={{ scale: 1.06, rotate: [0, -2, 2, 0] }}
              transition={{ type: "spring", stiffness: 220, damping: 16 }}
            />
            <h1 className="text-3xl font-bold text-foreground">Bem-vindo</h1>
            <p className="text-muted-foreground mt-2 text-sm">Faça login para continuar</p>
          </motion.div>

          <form onSubmit={handleLogin} className="space-y-4">
            <AuthField
              id="login-email"
              label="Email"
              icon={Mail}
              type="email"
              placeholder="Digite seu email"
              value={email}
              onChange={setEmail}
              disabled={loading}
              autoComplete="email"
              missing={isMissing("login-email", email)}
              shakeRound={shakeRound}
            />
            <AuthField
              id="login-password"
              label="Senha"
              icon={Lock}
              type={mostrarSenha ? "text" : "password"}
              placeholder="Digite sua senha"
              value={senha}
              onChange={setSenha}
              disabled={loading}
              autoComplete="current-password"
              missing={isMissing("login-password", senha)}
              shakeRound={shakeRound}
              reveal={{ shown: mostrarSenha, onToggle: () => setMostrarSenha(!mostrarSenha), showLabel: "Mostrar senha", hideLabel: "Ocultar senha", keyPrefix: "login" }}
            />

            <motion.div variants={authItemVariants} className="flex justify-end">
              <button
                type="button"
                onClick={() => setForgotPasswordOpen(true)}
                disabled={loading}
                className="text-sm text-purple-400 hover:text-purple-300 transition disabled:opacity-60"
              >
                Esqueci minha senha
              </button>
            </motion.div>

            <motion.button
              variants={authItemVariants}
              whileHover={!loading ? { scale: 1.02 } : {}}
              whileTap={!loading ? { scale: 0.98 } : {}}
              disabled={loading}
              type="submit"
              className="w-full bg-purple-600 hover:bg-purple-700 transition rounded-xl py-3 text-white text-base font-semibold flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Entrando...
                </>
              ) : (
                "Entrar"
              )}
            </motion.button>
          </form>

          <motion.p variants={authItemVariants} className="text-center text-sm text-muted-foreground mt-4">
            Não tem uma conta?{" "}
            <button type="button" onClick={() => navigate("/register")} className="text-purple-400 hover:text-purple-300 font-semibold transition">
              Criar conta
            </button>
          </motion.p>

          <motion.div variants={authItemVariants} className="flex items-center gap-4 my-4">
            <div className="flex-1 h-px bg-border" />
            <span className="text-muted-foreground text-sm">ou continue com</span>
            <div className="flex-1 h-px bg-border" />
          </motion.div>

          <motion.div variants={authItemVariants}>
            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleGoogleLogin}
              disabled={loading}
              type="button"
              className="w-full bg-secondary hover:bg-secondary/80 transition rounded-xl py-3 flex items-center justify-center gap-3 text-foreground font-medium disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <FcGoogle className="text-2xl" />
                  Continuar com Google
                </>
              )}
            </motion.button>
          </motion.div>
        </motion.div>
      </motion.div>

      <ForgotPasswordModal open={forgotPasswordOpen} onClose={() => setForgotPasswordOpen(false)} initialEmail={email} />
    </div>
  );
}
