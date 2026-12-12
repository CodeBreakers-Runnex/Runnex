# Plano de ação: ideias novas

Ordem sugerida: da mais simples e urgente para a maior. Estimativas aproximadas.

## 1. Aviso no chatbot (1 a 2 dias)

- Colocar o aviso "não substitui nutricionista ou médico" em todas as respostas de nutrição, suplementos, emagrecimento e saúde (`backend/app/chatbot_logic.py`, constante `AVISO_NUTRICAO`).
- Trocar os números sem base, como "60 a 100 calorias por km" e "dieta é 70% do resultado".
- Manter o chatbot só com orientação geral, sem montar dieta (isso é atribuição de nutricionista).
- Escrever testes do backend que garantam o aviso.

## 2. Skeleton shimmer (2 a 3 dias)

- Usar o `src/components/ui/skeleton.tsx` que já existe, no formato de cada tela, para ela não "pular" quando os dados chegam.
- Primeiro Feed, Social e Perfil; depois Eventos, Grupos, Tênis e Pet.
- Respeitar a opção "reduzir movimento" do celular (cinza parado em vez de brilho).
- Se der erro, mostrar o "tentar de novo" que as telas já têm, sem deixar o esqueleto preso.
- Ficam de fora a tela de corrida, o login, o cadastro e os botões de salvar.

## 3. Botão "?" de ajuda (cerca de 1 semana)

- Criar um `HelpButton` reutilizável sobre o `ui/tooltip.tsx`, igual em todas as telas.
- Dentro dele, o link "Perguntar ao treinador", que abre o chat com a dúvida já escrita.
- Colocar primeiro em RunCoins, pet, XP e níveis e tênis.

## 4. Sininho de notificações (2 a 3 semanas)

- Avisos de tênis perto do limite de km, meta semanal em risco, treino agendado e muito tempo sem treinar.
- O aviso de saúde precisa de texto cuidadoso, sem soar como diagnóstico. Exemplo: "Faz tempo que você não treina. Antes de voltar, considere uma avaliação física."
- Uma opção para desligar cada tipo de aviso.
- Começar por notificações locais (sem servidor) e testar no celular. Push pelo servidor fica para depois.

## 5. Aba Profissionais no lugar de Eventos, em Social (sprint própria)

- Antes, decidir com o grupo onde os eventos vão ficar (hoje aparecem na barra inferior e na aba de Social).
- Três filtros: Assessorias, Comunidades e Profissionais solo.
- O perfil do profissional mostra especialidade (treinador, nutricionista, fisioterapeuta), cidade e contato.
- No cadastro, perguntar se a pessoa é profissional e se tem registro (CREF, CRN, CREFITO).
- Inclui cadastro, perfil, busca e backend.
