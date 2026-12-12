import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Lock, Loader2, ArrowLeft, Check } from "lucide-react";
import { motion } from "framer-motion";
import { getFirebaseAuthErrorMessage } from "@/lib/firebaseAuthErrors";
import { validateRegistration, type RegisterFieldId } from "@/lib/registerValidation";
import { registerAccount } from "@/services/registerAccount";
import { GLASS_CARD_CLASS } from "@/components/GlassCard";
import AuthField from "@/components/auth/AuthField";
import { authContainerVariants, authItemVariants } from "@/lib/authMotion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import logo from "@/assets/LogoNova-login.png";

export default function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  // Campos que estavam vazios no último envio: ficam em vermelho e tremem,
  // em vez de um aviso em texto. O vermelho some quando o campo é preenchido.
  const [missingFields, setMissingFields] = useState<RegisterFieldId[]>([]);
  const [shakeRound, setShakeRound] = useState(0);
  const isMissing = (id: RegisterFieldId, value: string) => missingFields.includes(id) && !value.trim();

  async function handleRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const result = validateRegistration({ username, email, confirmEmail, password, confirmPassword, termsAccepted });
    if (result.kind === "missing") {
      setMissingFields(result.fields);
      setShakeRound((round) => round + 1);
      document.getElementById(result.fields[0])?.focus();
      return;
    }
    setMissingFields([]);
    if (result.kind === "error") {
      toast.error(result.message);
      return;
    }

    try {
      setLoading(true);
      const profileCreated = await registerAccount(result.username, result.email, password);

      if (profileCreated) {
        toast.success(`Bem-vindo, ${result.username}! Sua conta foi criada com sucesso.`);
      } else {
        toast.warning(
          "Sua conta foi criada, mas não conseguimos salvar seu perfil agora. Vamos tentar novamente na próxima tela.",
          { duration: 8000 },
        );
      }

      // Fase 1.5: manda para a tela de confirmação de email antes do perfil —
      // navegar direto para /complete-profile bypassava o gate do
      // PrivateRoute, já que essa rota é pública.
      navigate("/verificar-email", { replace: true, state: { from: "register" } });
    } catch (error: unknown) {
      console.error("Erro completo ao criar conta:", error);
      toast.error(getFirebaseAuthErrorMessage(error, "register"));
    } finally {
      setLoading(false);
    }
  }

  const fieldProps = (id: RegisterFieldId, value: string) => ({ id, value, missing: isMissing(id, value), shakeRound, disabled: loading });

  return (
    <div className="min-h-[100svh] bg-background px-4 py-6 relative overflow-y-auto">
      {/* Fundo animado */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-10 left-10 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -40, 0], y: [0, 40, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-10 right-10 w-80 h-80 bg-pink-500/20 rounded-full blur-3xl"
        />
      </div>

      <div className="relative z-10 min-h-[calc(100svh-3rem)] flex items-center justify-center">
        <motion.div variants={authContainerVariants} initial="hidden" animate="visible" className="w-full max-w-[440px]">
          <motion.div variants={authItemVariants} className={cn(GLASS_CARD_CLASS, "p-5 sm:p-8 shadow-2xl")}>
            <motion.button
              variants={authItemVariants}
              type="button"
              disabled={loading}
              onClick={() => navigate("/login")}
              whileHover={!loading ? { x: -3 } : {}}
              whileTap={!loading ? { scale: 0.95 } : {}}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-purple-400 transition mb-2 disabled:opacity-60"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para o login
            </motion.button>

            <motion.div variants={authItemVariants} className="flex flex-col items-center mb-6">
              <motion.img
                src={logo}
                alt="Logo Runnex"
                className="w-24 h-24 sm:w-28 sm:h-28 object-contain mb-2 drop-shadow-2xl"
                whileHover={{ scale: 1.06, rotate: [0, -2, 2, 0] }}
                transition={{ type: "spring", stiffness: 220, damping: 16 }}
              />
              <h1 className="text-3xl font-bold text-foreground">Crie sua conta</h1>
              <p className="text-muted-foreground mt-2 text-sm text-center">Comece sua jornada com o Runnex</p>
            </motion.div>

            <form onSubmit={handleRegister} className="space-y-4">
              <AuthField
                {...fieldProps("username", username)}
                label="Nome de usuário"
                icon={User}
                type="text"
                maxLength={30}
                showCounter
                placeholder="Digite seu nome de usuário"
                onChange={(value) => setUsername(value.replace(/[^a-zA-Z0-9]/g, ""))}
                autoComplete="username"
                hint="Apenas letras e números, sem símbolos."
              />
              <AuthField
                {...fieldProps("email", email)}
                label="Email"
                icon={Mail}
                type="email"
                placeholder="Digite seu email"
                onChange={setEmail}
                autoComplete="email"
              />
              <AuthField
                {...fieldProps("confirmEmail", confirmEmail)}
                label="Confirmar email"
                icon={Mail}
                type="email"
                placeholder="Digite seu email novamente"
                onChange={setConfirmEmail}
                autoComplete="email"
              />
              <AuthField
                {...fieldProps("password", password)}
                label="Senha"
                icon={Lock}
                type={showPassword ? "text" : "password"}
                placeholder="Crie uma senha"
                onChange={setPassword}
                autoComplete="new-password"
                reveal={{ shown: showPassword, onToggle: () => setShowPassword((current) => !current), showLabel: "Mostrar senha", hideLabel: "Ocultar senha", keyPrefix: "password" }}
                hint="Use pelo menos 6 caracteres, com letras e números. Para reforçar a segurança, inclua também símbolos (ex: @, #, !)."
              />
              <AuthField
                {...fieldProps("confirmPassword", confirmPassword)}
                label="Confirmar senha"
                icon={Lock}
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Digite sua senha novamente"
                onChange={setConfirmPassword}
                autoComplete="new-password"
                reveal={{ shown: showConfirmPassword, onToggle: () => setShowConfirmPassword((current) => !current), showLabel: "Mostrar confirmação de senha", hideLabel: "Ocultar confirmação de senha", keyPrefix: "confirm" }}
              />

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
                    Criando conta...
                  </>
                ) : (
                  "Criar conta"
                )}
              </motion.button>
            </form>

            <motion.div variants={authItemVariants} className="flex items-start gap-3 mt-4">
              <button
                type="button"
                role="checkbox"
                aria-checked={termsAccepted}
                aria-label="Aceitar os Termos de Uso e a Política de Privacidade"
                onClick={() => setTermsAccepted((prev) => !prev)}
                disabled={loading}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition disabled:opacity-60 ${
                  termsAccepted ? "bg-purple-600 border-purple-500" : "bg-secondary border-input"
                }`}
              >
                {termsAccepted && <Check size={13} className="text-white" strokeWidth={3} />}
              </button>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Li e concordo com os{" "}
                <button type="button" onClick={() => navigate("/termos-e-privacidade")} className="text-purple-400 hover:text-purple-300 transition">
                  Termos de Uso e Política de Privacidade
                </button>
                .
              </p>
            </motion.div>

            <motion.p variants={authItemVariants} className="text-center text-sm text-muted-foreground mt-4">
              Já possui uma conta?{" "}
              <button
                type="button"
                disabled={loading}
                onClick={() => navigate("/login")}
                className="text-purple-400 hover:text-purple-300 font-semibold transition disabled:opacity-60"
              >
                Entrar
              </button>
            </motion.p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
