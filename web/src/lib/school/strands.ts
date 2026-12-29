/*
 * The six financial-literacy strands from the School Dashboard deck, and a PROPOSED mapping of the
 * existing missions onto them (missions carry no strand in the database). The mapping is for Jefferson
 * to confirm; a mission that is not listed here simply does not count towards any strand.
 */
export type StrandId = "money" | "planning" | "entrepreneurship" | "investing" | "markets" | "collaboration";

export type Strand = { id: StrandId; title: string; blurb: string };

export const STRANDS: readonly Strand[] = [
  { id: "money", title: "Money fundamentals", blurb: "Recognising money, value and simple transactions" },
  { id: "planning", title: "Financial planning", blurb: "Needs and wants, saving, budgeting and choices" },
  { id: "entrepreneurship", title: "Entrepreneurship", blurb: "Ideas, customers, products, costs and profit" },
  { id: "investing", title: "Investing & wealth building", blurb: "Long-term thinking, risk and basic investment concepts" },
  { id: "markets", title: "Markets & business systems", blurb: "Competition, business models and market awareness" },
  { id: "collaboration", title: "Collaboration & leadership", blurb: "Teamwork, communication and decision-making" },
];

export const MISSION_STRAND: Readonly<Record<string, StrandId>> = {
  m_4_6_lost_coins: "money",
  m_4_6_picnic: "money",
  m_4_6_bicycle: "planning",
  m_4_6_playground: "collaboration",
  m_4_6_rainy_umbrella: "planning",
  m_7_9_birthday_party: "planning",
  m_7_9_lemonade: "entrepreneurship",
  m_7_9_toy_shop: "entrepreneurship",
  m_7_9_pizza_festival: "collaboration",
  m_10_12_clothing_brand: "entrepreneurship",
  m_10_12_keep_running: "markets",
  m_10_12_business_island: "markets",
  m_10_12_battle_of_brands: "markets",
  m_13_15_side_hustle: "entrepreneurship",
  m_13_15_budget_boss: "planning",
  m_13_15_investment_arena: "investing",
  m_13_15_big_purchase: "investing",
};

export const strandTitle = (id: StrandId): string => STRANDS.find((s) => s.id === id)?.title ?? id;
