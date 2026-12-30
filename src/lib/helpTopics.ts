// Textos do botão "?" das telas. Cada tema tem a explicação curta e a
// pergunta que abre o treinador virtual (o backend sabe responder cada uma).
export type HelpTopicId = "runcoins" | "xp" | "pet" | "tenis";

export interface HelpTopic {
  title: string;
  text: string;
  question: string;
}

export const HELP_TOPICS: Record<HelpTopicId, HelpTopic> = {
  runcoins: {
    title: "RunCoins",
    text: "Cada 1 km corrido vale 1 RunCoin, desde que você já tenha adotado um pet. Use as moedas para comprar acessórios na loja do pet.",
    question: "O que são RunCoins e como eu ganho?",
  },
  xp: {
    title: "XP e níveis",
    text: "Cada km vale 100 XP, com 20% a mais se o ritmo médio for mais rápido que 5:00/km. O XP total define o nível: Iniciante, Corredor (1.000), Avançado (5.000), Elite (15.000) e Lenda (50.000).",
    question: "Como funcionam o XP e os níveis?",
  },
  pet: {
    title: "Humor do pet",
    text: "O pet segue sua sequência de dias correndo: com 3 dias ou mais ele fica feliz, com 1 ou 2 pede uma corrida, e sem sequência sente sua falta.",
    question: "Como funciona o humor do pet?",
  },
  tenis: {
    title: "Desgaste do tênis",
    text: "O app soma os km das corridas ligadas a cada tênis. Com 80% do limite que você definiu ele avisa; com 100%, ou se você marcar como gasto, mostra que é hora de trocar.",
    question: "Como o Runnex calcula o desgaste do tênis?",
  },
};
