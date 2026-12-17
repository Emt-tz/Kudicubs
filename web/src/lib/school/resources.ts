import type { StrandId } from "./strands";

/*
 * Teacher resources: discussion prompts and offline activities linked to each strand.
 * DRAFT classroom content written for this first version. It is authored text, not learner data,
 * and is for Jefferson / the curriculum lead to review before schools see it. All money is pretend.
 */
export type Resource = { strand: StrandId; prompts: string[]; activities: { title: string; how: string; minutes: number }[] };

export const RESOURCES: readonly Resource[] = [
  {
    strand: "money",
    prompts: ["How do you know which coin or note is worth more? What helps you tell?", "If you give the shopkeeper a big note for something small, what should come back to you?"],
    activities: [{ title: "Pretend shop", how: "Set up a corner shop with price tags. Pairs take turns buying and giving change with paper money.", minutes: 20 }],
  },
  {
    strand: "planning",
    prompts: ["What is the difference between something you need and something you want? Can one thing be both?", "You have 10 pretend coins and a goal that costs 25. What could you do this week?"],
    activities: [
      { title: "Needs and wants sort", how: "Groups sort picture cards into needs and wants, then defend one hard card to the class.", minutes: 15 },
      { title: "Party budget", how: "Give each group a pretend budget and a list of party items to choose from. Compare the choices.", minutes: 30 },
    ],
  },
  {
    strand: "entrepreneurship",
    prompts: ["Who is your customer, and what do they need? How do you know?", "What happens to profit if your costs go up but your price stays the same?"],
    activities: [{ title: "Market day stall", how: "Teams design a product, set a price that covers costs and pitch it to the class in one minute.", minutes: 40 }],
  },
  {
    strand: "investing",
    prompts: ["Why might waiting longer help money grow? What could go wrong?", "Would you put all your pretend coins in one place? Why or why not?"],
    activities: [{ title: "Spread the risk", how: "Groups share 100 pretend coins across three imaginary choices, then react to a surprise event card.", minutes: 25 }],
  },
  {
    strand: "markets",
    prompts: ["Two shops sell the same item. How can one still win customers without the lowest price?", "What does a business need to keep running each week?"],
    activities: [{ title: "Competing stalls", how: "Two teams sell the same product and adjust price or service across three rounds of customer cards.", minutes: 30 }],
  },
  {
    strand: "collaboration",
    prompts: ["What did your team do well when you made a choice together? What would you change?", "How did you make sure everyone's idea was heard?"],
    activities: [{ title: "Team playground plan", how: "Teams agree a shared budget to build a playground. Each member leads one decision and reports back.", minutes: 30 }],
  },
];
