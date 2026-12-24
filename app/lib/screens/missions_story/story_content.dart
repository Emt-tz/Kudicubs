/// Content for the missions that follow the content deck's list (4–6: five, 7–9: four,
/// 10–12: four, 13–15: four). The four first missions with their own screens (Lost Coins,
/// Birthday Party, Clothing Brand, Side Hustle) keep those; every other mission is data here
/// and is played by the story player: a short scene, a few choices, and after each choice a
/// pop-up that explains why it was a saving, spending or sharing move.
library;

import '../../core/data/models.dart';

/// One choice card. [smart] marks the move the lesson is steering towards; the pop-up
/// [why] explains the idea in kid words either way (never shaming).
class StoryChoice {
  const StoryChoice(this.label, this.sub, this.why, {this.smart = false});
  final String label;
  final String sub;
  final String why;
  final bool smart;
}

class StoryStep {
  const StoryStep(this.prompt, this.idea, this.choices);
  final String prompt;

  /// Short idea name shown on the pop-up ("Saving", "Spending", "Sharing", "Budget", ...).
  final String idea;
  final List<StoryChoice> choices;
}

class StoryMission {
  const StoryMission({
    required this.id,
    required this.band,
    required this.title,
    required this.intro,
    required this.steps,
    required this.coins,
    required this.xp,
    required this.badgeId,
  });

  final String id;
  final AgeBand band;
  final String title;
  final String intro;
  final List<StoryStep> steps;
  final int coins;
  final int xp;
  final String badgeId;

  /// Smart choices needed for the full reward (a majority of the steps).
  int get needed => (steps.length + 1) ~/ 2;
}

/// Missions that already have their own full screens; the player never handles these.
const Set<String> ownFlowMissionIds = {
  'm_4_6_lost_coins',
  'm_7_9_birthday_party',
  'm_10_12_clothing_brand',
  'm_13_15_side_hustle',
};

/// `/mission/<band>` for the four hand-built flows, else `/play/<id>`.
String routeForMission(String missionId, AgeBand band) {
  if (ownFlowMissionIds.contains(missionId))
    return '/mission/${band.label.replaceAll('–', '-')}';
  return '/play/$missionId';
}

StoryMission? storyMissionById(String id) {
  for (final m in storyMissions) {
    if (m.id == id) return m;
  }
  return null;
}

const List<StoryMission> storyMissions = [
  // ---------------------------------------------------------------- ages 4–6
  StoryMission(
    id: 'm_4_6_picnic',
    band: AgeBand.b4_6,
    title: 'Shopping for a Picnic',
    intro:
        'Kudi is going on a picnic and has a few coins to shop with. Help him pick what the picnic needs.',
    coins: 25,
    xp: 30,
    badgeId: 'badge.smart_sorter',
    steps: [
      StoryStep('What does Kudi need first for a picnic?', 'Needs and wants', [
        StoryChoice(
          'Bread and water',
          'Food to eat and drink',
          'Bread and water are needs. We need them to feel good, so we get them first.',
          smart: true,
        ),
        StoryChoice(
          'A big toy robot',
          'Fun, but not for eating',
          'A toy is a want. It is fun, but it can wait until the needs are done.',
        ),
        StoryChoice(
          'Fancy stickers',
          'Shiny and nice',
          'Stickers are a want. Needs go first, then we look at wants.',
        ),
      ]),
      StoryStep('Kudi has 3 coins left. What is next?', 'Spending', [
        StoryChoice(
          'Fruit to share',
          'Something for everyone',
          'Spending on something to share makes the picnic better for everyone.',
          smart: true,
        ),
        StoryChoice(
          'Candy just for me',
          'Sweet and quick',
          'Candy is tasty, but it is gone fast. Sharing lasts longer.',
        ),
        StoryChoice(
          'Nothing, keep the coins',
          'Save for later',
          'Saving is good too! This time a little fruit makes a better picnic.',
        ),
      ]),
      StoryStep('There is one coin left over. What now?', 'Saving', [
        StoryChoice(
          'Put it in the savings jar',
          'For another day',
          'Saving a coin now means you have it later. Small coins add up!',
          smart: true,
        ),
        StoryChoice(
          'Buy one more snack',
          'Eat it right away',
          'A snack is nice, but coins you spend are gone. Saved coins keep growing in the jar.',
        ),
        StoryChoice(
          'Give it away',
          'Share with a friend',
          'Sharing is kind. A saved coin is yours to choose with later.',
        ),
      ]),
    ],
  ),
  StoryMission(
    id: 'm_4_6_bicycle',
    band: AgeBand.b4_6,
    title: 'Saving for a Bicycle',
    intro:
        'Kudi wants a red bicycle. It costs a lot, so he has to save a little at a time. Help him keep going.',
    coins: 30,
    xp: 35,
    badgeId: 'badge.smart_saver',
    steps: [
      StoryStep(
        'Kudi gets 5 coins from helping at home. What does he do?',
        'Saving',
        [
          StoryChoice(
            'Put 3 in the bicycle jar',
            'Keep 2 to play with',
            'Saving part of every coin you get is how a big goal gets closer.',
            smart: true,
          ),
          StoryChoice(
            'Spend them all on sweets',
            'Yum, right now',
            'Sweets are gone quickly. A bicycle lasts for years.',
          ),
          StoryChoice(
            'Hide them and forget',
            'Nobody counts them',
            'Saved coins need a home and a count, so you can see them grow.',
          ),
        ],
      ),
      StoryStep(
        'A shop has a shiny whistle for 4 coins. Kudi wants it!',
        'Waiting',
        [
          StoryChoice(
            'Wait, the bicycle comes first',
            'The whistle can be next',
            'Waiting is hard but strong. Goals come first, little treats come after.',
            smart: true,
          ),
          StoryChoice(
            'Buy the whistle now',
            'It is so shiny',
            'The whistle is fun, but it makes the bicycle jar wait longer.',
          ),
          StoryChoice(
            'Ask Mum for the whistle',
            'Maybe she says yes',
            'Asking is okay, but saving your own coins feels even better.',
          ),
        ],
      ),
      StoryStep('The jar is almost full. What is Kudi proud of?', 'Goals', [
        StoryChoice(
          'Saving a little every week',
          'Small steps add up',
          'Small steps every week reached the goal. That is real saving!',
          smart: true,
        ),
        StoryChoice(
          'Finding coins on the road',
          'Lucky day',
          'Luck is nice, but saving a little each time is what you can always do.',
        ),
        StoryChoice(
          'Asking for more coins',
          'More is faster',
          'Asking can help, but your own saving is yours to be proud of.',
        ),
      ]),
    ],
  ),
  StoryMission(
    id: 'm_4_6_playground',
    band: AgeBand.b4_6,
    title: 'Building a Playground Together',
    intro:
        'The neighbourhood cubs want a playground. Nobody has enough coins alone, but together they might!',
    coins: 30,
    xp: 35,
    badgeId: 'badge.kind_friend',
    steps: [
      StoryStep('Each cub has 2 coins. How do they get a swing?', 'Sharing', [
        StoryChoice(
          'Everyone puts coins together',
          'Many coins make a swing',
          'When friends share coins, they can build things nobody could buy alone.',
          smart: true,
        ),
        StoryChoice(
          'Each cub buys their own toy',
          'Just for me',
          'Own toys are fun, but one swing for everyone is even better.',
        ),
        StoryChoice(
          'Wait for a grown-up',
          'Maybe they will pay',
          'Grown-ups can help, but cubs can do a lot together too.',
        ),
      ]),
      StoryStep(
        'One friend has no coins today. What do the cubs do?',
        'Kindness',
        [
          StoryChoice(
            'Let them help paint instead',
            'Everyone can do something',
            'Sharing is not only coins. Time and help count too!',
            smart: true,
          ),
          StoryChoice(
            'Tell them to stay home',
            'No coins, no play',
            'Everyone belongs. Finding a way to include a friend is the kind choice.',
          ),
          StoryChoice(
            'Take their turn',
            'More for us',
            'Fair turns keep playgrounds fun for everyone.',
          ),
        ],
      ),
      StoryStep('There are 4 coins left. What is best?', 'Choices', [
        StoryChoice(
          'Save 2 for repairs, spend 2 on paint',
          'A bit for later too',
          'Keeping a little for repairs means the playground stays nice for a long time.',
          smart: true,
        ),
        StoryChoice(
          'Spend all 4 on sweets',
          'A party for the cubs',
          'A treat is fun once. A playground is fun every day.',
        ),
        StoryChoice(
          'Give all 4 to one cub',
          'Just one gets them',
          'Sharing means thinking of the whole group.',
        ),
      ]),
    ],
  ),
  StoryMission(
    id: 'm_4_6_rainy_umbrella',
    band: AgeBand.b4_6,
    title: 'The Rainy Day Umbrella',
    intro:
        'Dark clouds are coming. Kudi saved a few coins, and today they might be needed for something important.',
    coins: 25,
    xp: 30,
    badgeId: 'badge.hard_worker',
    steps: [
      StoryStep('It might rain tomorrow. What helps Kudi most?', 'Planning', [
        StoryChoice(
          'Keep coins for an umbrella',
          'Be ready for rain',
          'Saving some coins for a rainy day means you are ready when something happens.',
          smart: true,
        ),
        StoryChoice(
          'Spend all coins on a balloon',
          'Fun today',
          'A balloon is fun now, but if it rains you will have no coins for an umbrella.',
        ),
        StoryChoice(
          'Hope it will not rain',
          'Maybe the sun stays',
          'Hoping is nice, but planning keeps you dry.',
        ),
      ]),
      StoryStep(
        'The umbrella costs 6 coins. Kudi has 8. What does he do?',
        'Spending',
        [
          StoryChoice(
            'Buy the umbrella, keep 2',
            'Pay for the need first',
            'When you need something, buy it, and keep what is left.',
            smart: true,
          ),
          StoryChoice(
            'Buy two umbrellas',
            'One for a friend and one for me',
            'Sharing is kind, but then there is nothing left for later.',
          ),
          StoryChoice(
            'Buy a toy instead',
            'It is on sale',
            'Toys are fun, but being dry is the need today.',
          ),
        ],
      ),
      StoryStep('The rain stopped and Kudi has 2 coins. What now?', 'Saving', [
        StoryChoice(
          'Add them to the savings jar',
          'Another rainy day will come',
          'Rainy days come again. Your savings are ready when they do.',
          smart: true,
        ),
        StoryChoice(
          'Spend them right away',
          'Treat time',
          'Treats are fine sometimes. Saving first keeps you ready.',
        ),
        StoryChoice(
          'Lose track of them',
          'Forget where they went',
          'Counting your coins keeps them safe.',
        ),
      ]),
    ],
  ),

  // ---------------------------------------------------------------- ages 7–9
  StoryMission(
    id: 'm_7_9_lemonade',
    band: AgeBand.b7_9,
    title: 'The Lemonade Challenge',
    intro:
        'You are opening a lemonade stand. Every choice changes how many coins you end up with.',
    coins: 40,
    xp: 40,
    badgeId: 'badge.smart_saver',
    steps: [
      StoryStep('Lemons and sugar cost 20 coins. Where do you get them?', 'Costs', [
        StoryChoice(
          'Buy a bag big enough for 20 cups',
          'Cheaper per cup',
          'Buying enough for many cups makes each cup cost less, so you keep more profit.',
          smart: true,
        ),
        StoryChoice(
          'Buy just 2 cups worth',
          'Safe and small',
          'Very small batches cost more per cup, so there is less left for you.',
        ),
        StoryChoice(
          'Skip sugar to save coins',
          'Sour lemonade',
          'Cutting the wrong cost hurts your drink, and customers stop coming.',
        ),
      ]),
      StoryStep('What price do you put on a cup?', 'Pricing', [
        StoryChoice(
          '3 coins, a little above cost',
          'Fair and fills a profit',
          'A price a bit above your cost gives you profit and keeps customers happy.',
          smart: true,
        ),
        StoryChoice(
          '1 coin, same as cost',
          'Cheapest in town',
          'If you charge what a cup costs, you earn nothing for your work.',
        ),
        StoryChoice(
          '10 coins, wow',
          'Rich customers only',
          'Too high and almost nobody buys. A fair price sells more.',
        ),
      ]),
      StoryStep(
        'You made 30 coins profit. What do you do with it?',
        'Saving and spending',
        [
          StoryChoice(
            'Save 15, spend 10 on supplies, share 5',
            'A bit of everything',
            'Splitting profit between saving, spending and sharing keeps your business and your heart strong.',
            smart: true,
          ),
          StoryChoice(
            'Spend all 30 on treats',
            'Big celebration',
            'Treats are fun, but with no savings you cannot buy lemons tomorrow.',
          ),
          StoryChoice(
            'Save all 30 and never spend',
            'Safe',
            'Saving is great, but a stand also needs supplies to keep selling.',
          ),
        ],
      ),
    ],
  ),
  StoryMission(
    id: 'm_7_9_toy_shop',
    band: AgeBand.b7_9,
    title: 'The Toy Shop',
    intro:
        'You have a birthday gift budget at the toy shop. A few toys catch your eye, so choose carefully.',
    coins: 35,
    xp: 40,
    badgeId: 'badge.smart_sorter',
    steps: [
      StoryStep(
        'You have 40 coins. A robot costs 35 and a puzzle 15. What do you check first?',
        'Compare',
        [
          StoryChoice(
            'How long each one will be fun',
            'Compare before buying',
            'Comparing price and fun before you pay is the smart-shopper habit.',
            smart: true,
          ),
          StoryChoice(
            'Whichever is shiniest',
            'It sparkles',
            'Shiny can fade. Thinking about it first helps you choose well.',
          ),
          StoryChoice(
            'What my friend bought',
            'Same as them',
            'Friends are fun, but your money should match what you like.',
          ),
        ],
      ),
      StoryStep('The robot is on sale for 25 coins. What do you do?', 'Value', [
        StoryChoice(
          'Buy it and keep the change',
          'A good deal helps',
          'A good deal means more coins left for you.',
          smart: true,
        ),
        StoryChoice(
          'Buy it and the puzzle too',
          'Spend everything',
          'Spending every coin leaves nothing for emergencies.',
        ),
        StoryChoice(
          'Leave without anything',
          'Too many choices',
          'Not choosing is a choice too, but you came for a gift!',
        ),
      ]),
      StoryStep('You have 15 coins left. What is the best plan?', 'Budget', [
        StoryChoice(
          'Save 10, spend 5 on wrapping',
          'A little treat, a little saved',
          'Using some now and saving some is a balanced plan.',
          smart: true,
        ),
        StoryChoice(
          'Spend all 15 on candy',
          'Sugar rush',
          'Candy fades fast. Saving a part keeps you ready.',
        ),
        StoryChoice(
          'Lend them to a friend with no plan',
          'Hope they return it',
          'Lending is a big choice. Think about it before you hand coins over.',
        ),
      ]),
    ],
  ),
  StoryMission(
    id: 'm_7_9_pizza_festival',
    band: AgeBand.b7_9,
    title: 'The Pizza Festival',
    intro:
        'The school festival needs pizza for everyone. Plan the order so the money lasts the whole day.',
    coins: 45,
    xp: 45,
    badgeId: 'badge.hard_worker',
    steps: [
      StoryStep(
        'There are 40 guests and a 100-coin budget. How many pizzas?',
        'Planning',
        [
          StoryChoice(
            '10 pizzas, 4 slices each',
            'Count first',
            'Counting guests first shows how much you need, so you do not run out or waste.',
            smart: true,
          ),
          StoryChoice(
            '25 pizzas, just in case',
            'Lots of food',
            'Too much food wastes coins that other parts of the festival need.',
          ),
          StoryChoice(
            '3 pizzas, they can share',
            'Very cheap',
            'Too little leaves guests hungry. Good planning is not just cheap.',
          ),
        ],
      ),
      StoryStep(
        'A pizza shop gives 10% off if you order early. What now?',
        'Smart choices',
        [
          StoryChoice(
            'Order early and save the extra coins',
            'A discount helps',
            'Discounts are free money for planners. Use them when you can.',
            smart: true,
          ),
          StoryChoice(
            'Wait until the last day',
            'No rush',
            'Waiting can miss the discount and the stock.',
          ),
          StoryChoice(
            'Order from three shops',
            'Many options',
            'Splitting too much makes the order harder and often costs more.',
          ),
        ],
      ),
      StoryStep(
        'There are 20 coins left over. What is the festival\'s best move?',
        'Saving and sharing',
        [
          StoryChoice(
            'Keep 10 for next year, give 10 to the school fund',
            'Save some, share some',
            'A planned split shows saving and kindness working together.',
            smart: true,
          ),
          StoryChoice(
            'Buy extra pizzas for the organisers',
            'A thank you',
            'Nice thought, but think about savings and the school too.',
          ),
          StoryChoice(
            'Spend it all on balloons',
            'More party',
            'Fun is great, but a plan for leftover coins is even better.',
          ),
        ],
      ),
    ],
  ),

  // --------------------------------------------------------------- ages 10–12
  StoryMission(
    id: 'm_10_12_keep_running',
    band: AgeBand.b10_12,
    title: 'Keep the Company Running',
    intro:
        'Your clothing brand is open. Now every week brings costs and surprises. Keep the company alive.',
    coins: 50,
    xp: 50,
    badgeId: 'badge.smart_saver',
    steps: [
      StoryStep(
        'Rent and wages are due, and sales are slow. What do you do first?',
        'Cash flow',
        [
          StoryChoice(
            'Pay the must-haves, delay the extras',
            'Needs first',
            'Cash flow means money in and out. Always cover the must-haves first.',
            smart: true,
          ),
          StoryChoice(
            'Pay for a new logo',
            'Looks matter',
            'A logo is nice, but rent and wages keep the doors open.',
          ),
          StoryChoice(
            'Skip rent this week',
            'Pay later',
            'Skipped bills usually come back bigger. It is better to plan around them.',
          ),
        ],
      ),
      StoryStep(
        'A big order comes in, but it needs extra material now.',
        'Risk',
        [
          StoryChoice(
            'Accept it and use savings to cover the material',
            'Savings are for growth too',
            'A safety fund can help you grow when the opportunity is real.',
            smart: true,
          ),
          StoryChoice(
            'Say no because it is risky',
            'Stay small',
            'Saying no is safe, but it can leave a good chance behind.',
          ),
          StoryChoice(
            'Borrow double what you need',
            'Extra just in case',
            'Borrowing more than needed adds costs you must pay back.',
          ),
        ],
      ),
      StoryStep(
        'The week ends with a small profit. How do you use it?',
        'Reinvesting',
        [
          StoryChoice(
            'Put half back into the company, keep half as a safety fund',
            'Grow and stay safe',
            'Reinvesting grows the company and a safety fund protects it.',
            smart: true,
          ),
          StoryChoice(
            'Take it all out as pocket money',
            'Reward yourself',
            'Rewards are okay, but taking everything stops the company from growing.',
          ),
          StoryChoice(
            'Spend it on a bigger shop sign',
            'Be seen',
            'A sign can help, but it should come from a plan, not a whim.',
          ),
        ],
      ),
    ],
  ),
  StoryMission(
    id: 'm_10_12_business_island',
    band: AgeBand.b10_12,
    title: 'Business Island',
    intro:
        'You have landed on Business Island, where every shop depends on the others. Pick how to grow your island business.',
    coins: 55,
    xp: 55,
    badgeId: 'badge.market_explorer',
    steps: [
      StoryStep(
        'The island needs more fresh fruit. Where do you set up?',
        'Supply and demand',
        [
          StoryChoice(
            'Near the harbour where visitors land',
            'Customers are there',
            'Setting up where customers are makes selling easier, and fewer stalls compete there.',
            smart: true,
          ),
          StoryChoice(
            'Far up the hill where it is quiet',
            'No competition',
            'No competition also means no customers. Demand matters.',
          ),
          StoryChoice(
            'Right next to three fruit stalls',
            'Copy what works',
            'Crowded spots split the same customers into smaller pieces.',
          ),
        ],
      ),
      StoryStep('A baker offers to buy fruit from you every day.', 'Partnering', [
        StoryChoice(
          'Say yes and agree a fair price',
          'A steady customer',
          'Steady customers make planning easy. A fair price is good for both.',
          smart: true,
        ),
        StoryChoice(
          'Charge triple',
          'Maximum profit',
          'Too high a price makes partners look elsewhere.',
        ),
        StoryChoice(
          'Give it away free',
          'Be generous',
          'Generous is kind, but a business also needs coins to keep going.',
        ),
      ]),
      StoryStep(
        'Storm season is coming. How do you protect your shop?',
        'Saving for risks',
        [
          StoryChoice(
            'Keep part of the profit as storm money',
            'Be ready',
            'A safety fund turns scary surprises into small bumps.',
            smart: true,
          ),
          StoryChoice(
            'Spend it all on decorations',
            'Look great',
            'Looks help, but storms do not care about decorations.',
          ),
          StoryChoice(
            'Close the shop for the whole season',
            'Safe but empty',
            'Closing stops the risk and the income. Planning is smarter.',
          ),
        ],
      ),
    ],
  ),
  StoryMission(
    id: 'm_10_12_battle_of_brands',
    band: AgeBand.b10_12,
    title: 'Battle of the Brands',
    intro:
        'A rival brand opens next door. Show how a smart brand wins customers without losing money.',
    coins: 60,
    xp: 60,
    badgeId: 'badge.pride_star',
    steps: [
      StoryStep('The rival cuts prices in half. What do you do?', 'Competing', [
        StoryChoice(
          'Keep your price and show why you are better',
          'Compete on value',
          'Winning on quality and service protects your profit.',
          smart: true,
        ),
        StoryChoice(
          'Cut prices below the rival',
          'Price war',
          'A price war can leave both of you with no profit.',
        ),
        StoryChoice(
          'Close the shop for a month',
          'Wait it out',
          'Customers forget quickly when you are not there.',
        ),
      ]),
      StoryStep(
        'You have 50 coins for marketing. Where do they go?',
        'Marketing',
        [
          StoryChoice(
            'Ask happy customers to tell friends, with a small thank you',
            'Word of mouth',
            'Happy customers are the cheapest and strongest advert.',
            smart: true,
          ),
          StoryChoice(
            'One huge billboard',
            'Everyone sees it',
            'A big spend on one thing is risky. Test small things first.',
          ),
          StoryChoice(
            'Spend it all on prizes',
            'Give away loads',
            'Prizes can bring people, but nothing makes them come back.',
          ),
        ],
      ),
      StoryStep('Your sales grow. What is your next smart move?', 'Growth', [
        StoryChoice(
          'Keep some profit as a cushion and add one new product',
          'Grow carefully',
          'Growing step by step with a cushion keeps the brand safe.',
          smart: true,
        ),
        StoryChoice(
          'Open three more shops at once',
          'Go big',
          'Growing too fast can run out of cash.',
        ),
        StoryChoice(
          'Stop and do nothing new',
          'Be happy',
          'Staying still is safe, but rivals keep moving.',
        ),
      ]),
    ],
  ),

  // --------------------------------------------------------------- ages 13–15
  StoryMission(
    id: 'm_13_15_budget_boss',
    band: AgeBand.b13_15,
    title: 'Budget Boss Challenge',
    intro:
        'You earn a monthly allowance and some side-hustle income. Plan a month where needs, wants and savings all fit.',
    coins: 55,
    xp: 55,
    badgeId: 'badge.smart_saver',
    steps: [
      StoryStep(
        'Your month starts with 200 coins. What is the first step?',
        'Budgeting',
        [
          StoryChoice(
            'Split it: needs, wants, savings',
            'Pay yourself first',
            'A simple split like 50% needs, 30% wants, 20% savings gives every coin a job.',
            smart: true,
          ),
          StoryChoice(
            'Spend as things come up',
            'Stay flexible',
            'Without a plan, money disappears and you cannot see where it went.',
          ),
          StoryChoice(
            'Put it all in savings',
            'Never spend',
            'Saving it all leaves no room for what you need this month.',
          ),
        ],
      ),
      StoryStep(
        'A friend invites you to a concert for 60 coins that is not in your plan.',
        'Trade-offs',
        [
          StoryChoice(
            'Check your wants budget and decide',
            'Use what you planned',
            'A budget does not say no, it helps you decide yes or no with facts.',
            smart: true,
          ),
          StoryChoice(
            'Pay it from your savings',
            'Savings are for emergencies',
            'Dipping into savings for fun makes it hard to hit your goals.',
          ),
          StoryChoice(
            'Say yes without thinking',
            'Do not miss out',
            'Spending without checking is how budgets quietly break.',
          ),
        ],
      ),
      StoryStep('Month end: 30 coins are unspent. What now?', 'Saving', [
        StoryChoice(
          'Move them to savings and review what worked',
          'Learn each month',
          'Reviewing your month makes the next plan better.',
          smart: true,
        ),
        StoryChoice(
          'Spend them so they do not go to waste',
          'Use it or lose it',
          'Unspent coins are not lost. They are next month\'s start.',
        ),
        StoryChoice(
          'Forget about them',
          'It is only 30',
          'Small amounts add up. Tracking them makes you a boss.',
        ),
      ]),
    ],
  ),
  StoryMission(
    id: 'm_13_15_investment_arena',
    band: AgeBand.b13_15,
    title: 'Investment Arena',
    intro:
        'Welcome to the arena. You have practice coins to try investing, with no real money at risk. Learn what risk and patience mean.',
    coins: 60,
    xp: 60,
    badgeId: 'badge.market_explorer',
    steps: [
      StoryStep(
        'You have 100 practice coins. How do you start?',
        'Diversifying',
        [
          StoryChoice(
            'Spread them across a few different options',
            'Do not put all eggs in one basket',
            'Spreading your coins means one bad pick cannot sink everything.',
            smart: true,
          ),
          StoryChoice(
            'Put all 100 in the hottest tip',
            'Everyone is talking about it',
            'One idea can fall hard. Spreading reduces the damage.',
          ),
          StoryChoice(
            'Keep all 100 under the mattress',
            'No risk',
            'No risk also means no growth, and prices rise over time.',
          ),
        ],
      ),
      StoryStep(
        'One of your picks drops 20% in a week. What do you do?',
        'Patience',
        [
          StoryChoice(
            'Check why, and stay calm if the idea is still good',
            'Do not panic',
            'Prices move up and down. Calm decisions beat fear.',
            smart: true,
          ),
          StoryChoice(
            'Sell everything right now',
            'Stop the loss',
            'Selling in a panic often turns a dip into a real loss.',
          ),
          StoryChoice(
            'Put in all your remaining coins',
            'Double down',
            'Doubling down on a bad moment can make losses bigger.',
          ),
        ],
      ),
      StoryStep(
        'Your coins grew a little. What is the smart long-term move?',
        'Time and growth',
        [
          StoryChoice(
            'Keep going regularly and give it time',
            'Patience pays',
            'Growing a little over a long time (compounding) is how small amounts become big.',
            smart: true,
          ),
          StoryChoice(
            'Take it all out to spend',
            'Enjoy the win',
            'Enjoying a win is okay, but the growth works best when you let it run.',
          ),
          StoryChoice(
            'Move everything into a new tip',
            'Chase the next one',
            'Chasing every tip is tiring and costly. A plan is better.',
          ),
        ],
      ),
    ],
  ),
  StoryMission(
    id: 'm_13_15_big_purchase',
    band: AgeBand.b13_15,
    title: 'The Big Purchase',
    intro:
        'You want a laptop for school projects and your side hustle. Plan how to get it without breaking your finances.',
    coins: 65,
    xp: 65,
    badgeId: 'badge.hard_worker',
    steps: [
      StoryStep(
        'The laptop costs 500 coins and you have 120. What is the plan?',
        'Goal saving',
        [
          StoryChoice(
            'Set a monthly saving amount and a date',
            'A goal with a plan',
            'A date and a monthly amount turn a wish into a plan.',
            smart: true,
          ),
          StoryChoice(
            'Buy it with a quick loan',
            'Have it now',
            'Loans cost extra. Be sure you can repay before borrowing.',
          ),
          StoryChoice(
            'Wait and see',
            'Maybe it will go on sale',
            'Waiting without a plan means the date never arrives.',
          ),
        ],
      ),
      StoryStep(
        'A cheaper laptop is 380 coins but a bit slower. What do you weigh?',
        'Value',
        [
          StoryChoice(
            'What you really need it for, not just the brand',
            'Needs over hype',
            'Buying for your real needs saves coins and still does the job.',
            smart: true,
          ),
          StoryChoice(
            'The most expensive one, it must be best',
            'Higher price, higher quality',
            'A higher price does not always mean better for you.',
          ),
          StoryChoice(
            'The one your friends have',
            'Fit in',
            'Your needs are not your friends\' needs. Choose for you.',
          ),
        ],
      ),
      StoryStep(
        'You reach the goal. What is the wise final step?',
        'Total cost',
        [
          StoryChoice(
            'Check warranty and extras before paying',
            'The full price matters',
            'Warranty, cases and repairs are part of the real cost.',
            smart: true,
          ),
          StoryChoice(
            'Pay the first price you see',
            'Done quickly',
            'A quick look at other shops can save a lot.',
          ),
          StoryChoice(
            'Add expensive extras you will not use',
            'Why not',
            'Unused extras are coins you cannot get back.',
          ),
        ],
      ),
    ],
  ),
];
