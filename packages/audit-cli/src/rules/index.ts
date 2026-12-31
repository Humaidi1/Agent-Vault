import type { Rule } from "../types.js";
import { av001Rule } from "./AV001.js";
import { av002Rule } from "./AV002.js";
import { av003Rule } from "./AV003.js";
import { av004Rule } from "./AV004.js";
import { av005Rule } from "./AV005.js";
import { av006Rule } from "./AV006.js";

/** All rules in stable code order (AV001 … AV006). */
export const allRules: Rule[] = [av001Rule, av002Rule, av003Rule, av004Rule, av005Rule, av006Rule];

export function findRule(code: string): Rule | undefined {
  return allRules.find((rule) => rule.code === code);
}
