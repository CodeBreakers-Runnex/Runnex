import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from "firebase/auth";
import { actionCodeSettings, auth } from "@/config/firebase";
import { createUserProfile } from "@/services/database";
import { LEGAL_VERSION } from "@/content/legalContent";

/**
 * Cria a conta no Firebase e o perfil no backend.
 * Só lança erro se a criação da conta falhar; depois disso nada relança.
 * Resolve `true` quando o perfil foi salvo.
 */
export async function registerAccount(username: string, email: string, password: string): Promise<boolean> {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);

  // A partir daqui a conta de autenticação já existe. Se qualquer coisa
  // abaixo falhar, o usuário não pode simplesmente reenviar este
  // formulário (o Firebase recusaria com "email já em uso"), então o
  // restante do fluxo nunca relança erro pra fora: sempre segue para
  // /complete-profile, que sabe criar/completar o documento do usuário
  // sozinho caso este passo não consiga.
  try {
    await updateProfile(userCredential.user, { displayName: username });
  } catch (displayNameError) {
    console.warn("Nao foi possivel definir o nome de exibicao no Auth:", displayNameError);
  }

  // Fase 1.5: sem isso, qualquer um cria conta com email de terceiro
  // sem nunca precisar confirmar que é dono dele. Best-effort: nunca
  // bloqueia o cadastro se o envio do email falhar.
  try {
    await sendEmailVerification(userCredential.user, actionCodeSettings);
  } catch (verificationError) {
    console.warn("Nao foi possivel enviar o email de verificacao:", verificationError);
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await createUserProfile(userCredential.user.uid, {
        displayName: username,
        photoURL: userCredential.user.photoURL,
        termsVersion: LEGAL_VERSION,
      });
      return true;
    } catch (profileError) {
      console.warn(`Falha ao criar perfil (tentativa ${attempt}/3):`, profileError);
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 600));
      }
    }
  }
  return false;
}
