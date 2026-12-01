import type { Question } from "./types";

type LevelQuestions = readonly [Question, Question, Question, Question];

const questionsByLevel: Readonly<Record<string, LevelQuestions>> = {
  "level-1": [
    {
      prompt: "Se x recebe 2 e depois recebe x + 3, qual é o valor final de x?",
      options: ["2", "5", "23", "3"],
      correctIndex: 1,
    },
    {
      prompt: "Qual estrutura permite repetir um bloco de instruções?",
      options: ["Variável", "Comentário", "Laço de repetição", "Condição"],
      correctIndex: 2,
    },
    {
      prompt: "Se idade vale 12, qual é o resultado de idade >= 18?",
      options: ["Falso", "Verdadeiro", "12", "18"],
      correctIndex: 0,
    },
    {
      prompt: "Um personagem começa com 10 pontos e perde 4. Quantos pontos sobram?",
      options: ["14", "4", "10", "6"],
      correctIndex: 3,
    },
  ],
  "level-2": [
    {
      prompt: "O placar começa em 0. Um laço soma 2 ao placar em cada uma de 4 rodadas. Qual é o valor final?",
      options: ["6", "4", "8", "10"],
      correctIndex: 2,
    },
    {
      prompt: "Uma porta abre se houver uma chave E a senha estiver correta. Há uma chave, mas a senha está errada. A porta abre?",
      options: ["Sim, porque há uma chave", "Não, porque as duas condições precisam ser verdadeiras", "Sim, porque basta uma condição", "Depende da ordem das condições"],
      correctIndex: 1,
    },
    {
      prompt: "Um laço percorre os números de 1 a 6. Ele mostra apenas os números com resto 0 na divisão por 2. O que aparece?",
      options: ["1, 3, 5", "2, 4", "1, 2, 3, 4, 5, 6", "2, 4, 6"],
      correctIndex: 3,
    },
    {
      prompt: "Uma função recebe n e devolve n × 2 + 1. Qual é o resultado quando n vale 4?",
      options: ["9", "8", "10", "6"],
      correctIndex: 0,
    },
  ],
  "level-3": [
    {
      prompt: "A lista [4, 7, 2, 9] começa no índice 0. Qual é a soma dos valores nos índices 1 e 3?",
      options: ["11", "16", "13", "9"],
      correctIndex: 1,
    },
    {
      prompt: "Um contador começa em 1. Enquanto for menor que 10, ele é dobrado. Quantas vezes o laço executa?",
      options: ["3", "5", "4", "10"],
      correctIndex: 2,
    },
    {
      prompt: "Para cada i de 1 a 3, um laço interno percorre j de 1 a i. Quantas vezes o laço interno executa no total?",
      options: ["6", "3", "9", "5"],
      correctIndex: 0,
    },
    {
      prompt: "Um programa percorre [3, 8, 5, 8] e soma só os valores maiores que 5. Qual é a soma final?",
      options: ["21", "13", "8", "16"],
      correctIndex: 3,
    },
  ],
  "level-4": [
    {
      prompt: "Uma função retorna 1 se n <= 1. Nos demais casos, retorna n × f(n − 2). Quanto vale f(6)?",
      options: ["24", "36", "48", "720"],
      correctIndex: 2,
    },
    {
      prompt: "Um laço usa i de 1 a 4. Para cada i, outro laço usa j de i a 4 e conta o par apenas quando i + j é par. Quantos pares são contados?",
      options: ["4", "5", "8", "6"],
      correctIndex: 3,
    },
    {
      prompt: "Uma busca binária procura 12 em [2, 4, 6, 8, 10, 12, 14]. O índice do meio é arredondado para baixo. Quais valores são consultados até encontrar 12?",
      options: ["8, 12", "8, 10, 12", "6, 10, 12", "8, 14, 12"],
      correctIndex: 0,
    },
    {
      prompt: "Comece com total = 0. Para cada valor de [2, 5, 4, 3], se for par, some o valor ao total. Se for ímpar, dobre o total. Qual é o total final?",
      options: ["12", "16", "18", "20"],
      correctIndex: 1,
    },
  ],
};

export function createQuestionPicker(levelId: string): () => Question {
  const bank = questionsByLevel[levelId];
  if (!bank) throw new Error(`Fase sem perguntas cadastradas: ${levelId}`);

  let remaining = [...bank];
  let previous: Question | undefined;

  return () => {
    if (remaining.length === 0) remaining = [...bank];

    // No começo de um novo ciclo, evite repetir a última pergunta exibida.
    const eligible = remaining.filter((question) => question !== previous);
    const selected = eligible[Math.floor(Math.random() * eligible.length)];
    remaining.splice(remaining.indexOf(selected), 1);
    previous = selected;
    return selected;
  };
}
