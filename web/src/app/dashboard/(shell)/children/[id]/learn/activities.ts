import type { AgeBand } from "../../../../_a/format";

export type HomeActivity = { title: string; intro: string; prompts: string[] };

// Family activities by age band. Plain copy, kept next to the screen (there is no table for it).
export const ACTIVITY_BY_BAND: Record<AgeBand, HomeActivity[]> = {
  b4_6: [
    { title: "Needs and wants hunt", intro: "Walk round the house or shop and point at things.", prompts: ["Do we need this or want this?", "What happens if we run out of it?", "What would you save your coins for?"] },
  ],
  b7_9: [
    { title: "The family shopping challenge", intro: "Plan a small shopping basket with a fixed budget.", prompts: ["What do we need?", "What do we want?", "How can we stay within budget?"] },
  ],
  b10_12: [
    { title: "Plan a small family event", intro: "Plan a snack stall or a small party with a budget and a way to pay for it.", prompts: ["Where could the money come from?", "What costs the most, and can we change it?", "What would make us a profit, or a loss?"] },
  ],
  b13_15: [
    { title: "Pretend business idea", intro: "Pick a small business idea and talk it through together.", prompts: ["Who are the customers?", "What are the costs and the price?", "What is the risk, and how could we save or invest the profit?"] },
  ],
};
