# Plano de ação: ideias novas

Ordem sugerida: da mais simples e urgente para a maior. Estimativas aproximadas.

## 1. Aviso no chatbot (1 a 2 dias)

Regra geral: o chatbot dá só orientação geral. Prescrever dieta é atividade privativa do nutricionista (Lei 8.234/1991), e o CFN tem guia de fiscalização para aplicativos de nutrição. Nada de dieta montada nem dose de suplemento.

Já está bem: pós-treino, hidratação, alimentação na corrida e reposição por duração (conferidas com ISSN e ACSM, com `AVISO_NUTRICAO`), e o aviso geral na tela do treinador.

O que mudar em `backend/app/chatbot_logic.py`:

| Assunto | Problema hoje | O que fazer |
|---|---|---|
| Suplementos | "Whey, creatina e cafeína podem ajudar", sem aviso, soa como indicação | Dizer que o efeito varia, sem dose; indicar nutricionista ou médico; acrescentar o aviso |
| Emagrecimento | "60 a 100 calorias por km" e "dieta é 70% do resultado" sem base | Tirar os números; gasto depende de peso e ritmo; indicar nutricionista; aviso |
| Pré-treino | Sem aviso | Acrescentar "varia de pessoa para pessoa" e o aviso |
| Lesões | Só lista nomes | "Dor que não passa ou piora: pare e procure um médico ou fisioterapeuta" |
| Frequência cardíaca | "220 menos a idade" como regra | Dizer que é estimativa e pode errar bastante; avaliação para quem tem problema cardíaco |
| Iniciante | Não fala de saúde | Avaliação médica para quem tem doença do coração, diabetes, pressão alta ou dor no peito (ACSM) |
| Respostas ensinadas (`aprender:`) | Resposta de saúde volta sem aviso | Acrescentar o aviso quando a pergunta ensinada for de nutrição ou saúde |

- Escrever testes do backend que garantam o aviso em cada um desses assuntos.
- Se o app for aberto ao público, pedir a um nutricionista que revise os textos.

Fontes:
- [Guia de fiscalização do CFN para aplicativos de nutrição](https://cfn.org.br/wp-content/uploads/2026/11/GUIA-PARA-FISCALIZACAO-Clinicas-de-Emagracimento-e-Aplicativos-de-Nutricao_compressed.pdf)
- [CFN: prescrição dietética como atividade privativa](https://www.cfn.org.br/wp-content/uploads/2023/11/AMPLIADA_PRESCRI%C3%87%C3%83O-DIET%C3%89TICA-COMO-ATIVIDADE-PRIVATIVA-DO-NUTRICIONISTA.pdf)
- [ISSN: cafeína e desempenho (2021)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7777221)
- [ACSM: triagem antes de começar exercício](https://www.acsm.org/blog-detail/acsm-certified-blog/2018/02/01/exercise-preparticipation-screening-removing-barriers-initiating-exercise)

## 2. Tela de conclusão de corrida (3 a 4 dias)

Hoje, ao salvar, aparece só "Corrida salva com sucesso!" e o app volta ao início. Um resumo no fim ajuda o usuário a ver o que conquistou.

- Comemoração curta (check ou pet animado, menos de 1 s; respeitar "reduzir movimento").
- Números: distância, tempo, ritmo médio, calorias e o mapa do percurso.
- Recompensas: XP ganho com a barra de nível subindo, RunCoins, conquista nova e recorde pessoal.
- Progresso da meta semanal.
- Avisos que hoje aparecem soltos: tênis perto do limite e treino da agenda concluído.
- Ações: "Concluir" (principal), "Compartilhar" e "Ver detalhes".

Cuidados:
- O backend (`POST /activities`) hoje devolve só `id` e `xpUpdateFailed`. Precisa devolver XP, RunCoins, conquistas e recordes ganhos.
- Corrida salva sem internet: versão da tela sem recompensas, com "será enviada quando a internet voltar".

## 3. Skeleton shimmer (2 a 3 dias)

- Usar o `src/components/ui/skeleton.tsx` que já existe, no formato de cada tela, para ela não "pular" quando os dados chegam.
- Primeiro Feed, Social e Perfil; depois Eventos, Grupos, Tênis e Pet.
- Respeitar a opção "reduzir movimento" do celular (cinza parado em vez de brilho).
- Se der erro, mostrar o "tentar de novo" que as telas já têm, sem deixar o esqueleto preso.
- Ficam de fora a tela de corrida, o login, o cadastro e os botões de salvar.

## 4. Botão "?" de ajuda (cerca de 1 semana)

- Criar um `HelpButton` reutilizável sobre o `ui/tooltip.tsx`, igual em todas as telas.
- Dentro dele, o link "Perguntar ao treinador", que abre o chat com a dúvida já escrita.
- Colocar primeiro em RunCoins, pet, XP e níveis e tênis.

## 5. Sininho de notificações (2 a 3 semanas)

- Avisos de tênis perto do limite de km, meta semanal em risco, treino agendado e muito tempo sem treinar.
- O aviso de saúde precisa de texto cuidadoso (pelo ACSM, quem está parado e sem doença pode voltar em intensidade moderada; quem tem doença do coração, metabólica ou renal precisa de liberação médica antes de treinar forte), sem soar como diagnóstico. Exemplo: "Faz tempo que você não treina. Antes de voltar, considere uma avaliação física."
- Uma opção para desligar cada tipo de aviso.
- Começar por notificações locais (sem servidor) e testar no celular. Push pelo servidor fica para depois.

## 6. Aba Profissionais no lugar de Eventos, em Social (sprint própria)

- Antes, decidir com o grupo onde os eventos vão ficar (hoje aparecem na barra inferior e na aba de Social).
- Três filtros: Assessorias, Comunidades e Profissionais solo.
- O perfil do profissional mostra especialidade (treinador, nutricionista, fisioterapeuta), cidade e contato.
- No cadastro, perguntar se a pessoa é profissional e se tem registro (CREF, CRN, CREFITO).
- Inclui cadastro, perfil, busca e backend.
