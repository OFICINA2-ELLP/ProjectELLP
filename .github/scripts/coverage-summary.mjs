// Escreve a cobertura (linhas, branches, funções e statements) no resumo do job do GitHub Actions.
// Uso: node coverage-summary.mjs "<título>" <coverage-summary.json> [arquivo-em-destaque ...]
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const [title, path, ...highlights] = process.argv.slice(2);
const METRICS = [
  ["lines", "Linhas"],
  ["branches", "Branches"],
  ["functions", "Funções"],
  ["statements", "Statements"],
];

const out = [];
if (!path || !existsSync(path)) {
  out.push(`### ${title}`, "", "Relatório de cobertura não encontrado (os testes falharam antes de gerá-lo?).", "");
} else {
  const report = JSON.parse(readFileSync(path, "utf8"));
  const row = (label, data) =>
    `| ${label} | ${METRICS.map(([key]) => `${data[key].pct}% (${data[key].covered}/${data[key].total})`).join(" | ")} |`;

  out.push(
    `### ${title}`,
    "",
    `| Escopo | ${METRICS.map(([, name]) => name).join(" | ")} |`,
    `|---|${METRICS.map(() => "---:").join("|")}|`,
    row("**Total**", report.total),
  );

  for (const wanted of highlights) {
    const entry = Object.entries(report).find(
      ([file]) => file !== "total" && file.replaceAll("\\", "/").endsWith(wanted),
    );
    if (entry) out.push(row(`\`${wanted}\``, entry[1]));
  }
  out.push("");
}

const text = out.join("\n");
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
else console.log(text);
