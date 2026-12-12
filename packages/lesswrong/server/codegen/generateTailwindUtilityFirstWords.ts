import { __unstable__loadDesignSystem } from "tailwindcss";

const firstWordOf = (utilityName: string) => utilityName.replace(/^-/, "").split("-")[0];

/**
 * The first word of every utility that Tailwind has, including the ones that
 * the given theme defines (eg "text", "flex", "mt"), for recognizing class
 * names that might be utilities without running the compiler; see
 * isTailwindClassName. Tailwind doesn't have a stable API for listing its
 * utilities, so this uses the one that its own editor tooling uses.
 */
export async function generateTailwindUtilityFirstWords(themeCss: string): Promise<string> {
  const designSystem = await __unstable__loadDesignSystem(`${themeCss}\n@tailwind utilities;`);
  const utilityNames = [...designSystem.utilities.keys("static"), ...designSystem.utilities.keys("functional")];
  const firstWords = [...new Set(utilityNames.map(firstWordOf))].filter(word => /^[a-z]+$/.test(word)).sort();
  if (firstWords.length === 0) {
    throw new Error("Tailwind didn't report any utilities");
  }
  return [
    "// Generated file - run 'npm run generate' to update.",
    "",
    `export const tailwindUtilityFirstWords = ${JSON.stringify(firstWords)};`,
    "",
  ].join("\n");
}
