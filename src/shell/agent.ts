import { footerGroups, type NavGroup, type ShellConfig } from "./config";

/**
 * The site's navigation as an llms.txt file (https://llmstxt.org): an H1 with the site name, the
 * description as a blockquote, then one H2 section of links per nav group. Serve it at
 * /llms.txt. Relative hrefs are made absolute against `baseUrl`; a link already listed in an
 * earlier section is not repeated.
 */
export function llmsTxt(config: ShellConfig, baseUrl: string): string {
  const groups: NavGroup[] = [
    { label: "Pages", links: config.nav },
    ...(config.sidebar ?? []),
    ...(config.footer?.groups ? footerGroups(config) : []),
  ];
  const seen = new Set<string>();
  const lines = [`# ${config.brand.label}`, ""];
  if (config.description) lines.push(`> ${config.description}`, "");

  for (const group of groups) {
    const entries = group.links.flatMap(({ label, href, description }) => {
      const url = new URL(href, baseUrl).href;
      if (seen.has(url)) return [];
      seen.add(url);
      return [`- [${label}](${url})${description ? `: ${description}` : ""}`];
    });
    if (entries.length) lines.push(`## ${group.label}`, "", ...entries, "");
  }
  return lines.join("\n").trimEnd() + "\n";
}
