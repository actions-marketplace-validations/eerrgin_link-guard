export function formatReport(report, options) {
  if (options.json) return `${JSON.stringify(report, null, 2)}\n`;
  const lines = [
    `link-guard  ${report.target}`,
    `sayfa ${report.summary.pagesScanned}  bağ ${report.summary.links}  tekil ${report.summary.unique}`,
    `ok ${report.summary.ok}  yönlendirme ${report.summary.redirect}  yavaş ${report.summary.slow}  kırık ${report.summary.broken}`,
    "",
  ];
  const interesting = report.findings.filter((item) => item.kind !== "ok");
  if (interesting.length === 0) {
    lines.push("Sorun bulunamadı.");
    return `${lines.join("\n")}\n`;
  }
  for (const item of interesting) {
    const via = item.hops > 1 ? `  hops=${item.hops}` : "";
    lines.push(
      `${item.kind.toUpperCase()}  ${item.status || "-"}  ${item.durationMs}ms${via}  ${item.to}`,
    );
    lines.push(`  from ${item.from}${item.error ? `  (${item.error})` : ""}`);
    if (item.chain?.length > 1) {
      lines.push(`  chain ${item.chain.map((hop) => `${hop.status} ${hop.url}`).join(" -> ")}`);
    }
  }
  return `${lines.join("\n")}\n`;
}
