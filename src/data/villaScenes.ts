import type { CharacterId, VillaRoom } from "@/lib/types";

/** How a line is delivered: "rage" shouts with both arms, "cheer" celebrates */
export type Mood = "calm" | "rage" | "cheer";

/** [who speaks (index in the scene's cast), what they say, how] */
export type Line = readonly [number, string, Mood?];
export type Script = readonly Line[];

/* ------------------------------------------------ Floor 0: a café table */

export const CAFE_CAST: readonly CharacterId[] = ["pepe", "bonk"];

export const CAFE_SCRIPTS: readonly Script[] = [
  [
    [0, "You bonked the sugar jar. In MY café."],
    [1, "The jar looked at me first."],
    [0, "I came here for one rare, quiet coffee."],
    [1, "Quiet coffee is just sad soup, Pepe."],
    [0, "I'm charging you rent for my feelings.", "rage"],
    [1, "Put it on my tab. And a cookie. Two cookies."],
  ],
  [
    [1, "Be honest. Did you sleep last night?"],
    [0, "I lay down and watched the chart breathe."],
    [1, "That's not sleep. That's a hobby."],
    [0, "It moved one percent and I felt everything."],
    [1, "I slept nine hours. Dreamed of a bigger bat."],
    [0, "Of course you did."],
  ],
  [
    [0, "Who's winning upstairs? I can hear the ring."],
    [1, "Shib and Doge again. Wojak bet his lunch."],
    [0, "He bets his lunch every day."],
    [1, "And every day he's hungry by noon."],
    [0, "We should send him a croissant."],
    [1, "I ate the croissant."],
  ],
  [
    [1, "What's in your cup? It's green."],
    [0, "Matcha. It matches my outlook."],
    [1, "Your outlook is a sad frog in a hoodie."],
    [0, "A RARE sad frog in a hoodie."],
    [1, "Okay, that's fair. Cheers."],
  ],
];

/* ------------------------------------------ Floor 1: a bout and two fans */

/** Two boxers, then the fan of the first and the fan of the second */
export const GYM_CAST: readonly CharacterId[] = [
  "doge",
  "shib",
  "wojak",
  "ansem",
];

/** Before the bell: placing bets */
export const GYM_BETS: readonly Script[] = [
  [
    [3, "500 candles on Shib. Right now!"],
    [2, "Doge. All of it. My whole bag!", "rage"],
    [3, "Your whole bag is one sandwich, Wojak."],
    [2, "It's a GOOD sandwich!", "rage"],
  ],
  [
    [2, "Double or nothing. I can feel it this time."],
    [3, "You felt it last time. You cried."],
    [2, "Those were WINNING tears!", "rage"],
    [3, "Shib in this round. I swear on my horns!"],
  ],
  [
    [3, "My horns say Shib wins!", "rage"],
    [2, "Your horns lost me my bus money!", "rage"],
    [3, "Then bet the bus!"],
  ],
];

/** While they fight */
export const GYM_FIGHT: readonly Script[] = [
  [
    [2, "HIT HIM, DOGE! That's my rent in there!", "rage"],
    [3, "SHIB! LEFT! YOUR OTHER LEFT!", "rage"],
    [2, "That was a foul! Where's the referee?!", "rage"],
    [3, "There is no referee. There is only Shib."],
    [2, "I can't watch. Tell me what's happening."],
    [3, "Your sandwich is getting destroyed!", "rage"],
  ],
  [
    [3, "CHARGE! Finish it, Shib!", "rage"],
    [2, "Doge, please. I have a family. I have a cat.", "rage"],
    [3, "You don't have a cat!"],
    [2, "I was GOING to get one if he won!", "rage"],
    [3, "Hahaha! Say goodbye to the cat!", "rage"],
  ],
  [
    [2, "Is he even blocking?! BLOCK! BLOCK!", "rage"],
    [3, "He blocks with his face. Very brave."],
    [2, "Take that back about my boxer!", "rage"],
    [3, "Make me, paper hands!", "rage"],
    [2, "I'm holding! I'm literally still holding!", "rage"],
  ],
];

/** After the bell, when the first boxer wins and when the second does */
export const GYM_RESULT: readonly [readonly Script[], readonly Script[]] = [
  [
    [
      [0, "Such knockout. Very gloves. Wow.", "cheer"],
      [2, "I WON! I never win! What do I do now?!", "cheer"],
      [3, "RIGGED! I want to see the gloves!", "rage"],
    ],
    [
      [2, "PAY UP, BULL! Every single candle!", "cheer"],
      [3, "Best of three! No! Best of NINE!", "rage"],
      [0, "Much win. Many naps now.", "cheer"],
    ],
  ],
  [
    [
      [1, "Loyal to the end. And faster.", "cheer"],
      [3, "BULLISH! Hand over the sandwich!", "cheer"],
      [2, "NOOO! My sandwich! My whole bag!", "rage"],
    ],
    [
      [3, "VICTORY! Stampede with me, Wojak!", "cheer"],
      [2, "I'm fine. This is fine. I'M NOT FINE!", "rage"],
      [1, "Fashionably late, but I showed up.", "cheer"],
    ],
  ],
];

/* --------------------------------------- Floor 2: the sofas in the centre */

export const SOFA_CAST: readonly CharacterId[] = ["chillguy", "wif", "mog"];

export const SOFA_SCRIPTS: readonly Script[] = [
  [
    [0, "Best seat in the villa. I'm never leaving."],
    [1, "You said that yesterday. And you stayed."],
    [0, "Yeah. It worked out."],
    [2, "The sofa has gained your aura. Sadly."],
    [1, "Can a sofa lose aura?"],
    [2, "It just did."],
  ],
  [
    [1, "Hot take. The hat is the main character."],
    [0, "You knitted everyone a hat, Wif."],
    [1, "Main characters bring hats."],
    [2, "I don't need a hat. I have aura."],
    [0, "I'll take one. Looks warm."],
    [1, "See? Chillguy gets it."],
  ],
  [
    [0, "They're still fighting downstairs."],
    [1, "Should we stop them?"],
    [2, "Never interrupt free entertainment."],
    [0, "Ansem's shouting so loud the lamp shook."],
    [1, "Maybe he lost."],
    [0, "Maybe he won. It sounds the same."],
  ],
  [
    [2, "Someone sat in my spot this morning."],
    [1, "It was me. It was warm. I'm sorry."],
    [2, "I walked past. I said nothing. You felt it."],
    [1, "I DID feel it. I moved instantly."],
    [0, "It's a sofa, guys. There's room."],
  ],
];

/* ------------------------------------- Floor 2: friends touring the rooms */

export const DUOS: readonly (readonly [CharacterId, CharacterId])[] = [
  ["trump", "whale"],
  ["pistacio", "popcat"],
];

export type TourRoom = Extract<
  VillaRoom,
  | "library"
  | "pump-arcade"
  | "candle-deck"
  | "park-bench"
  | "dance-rug"
  | "observatory"
>;

/** One conversation per room and duo, in the order of DUOS */
export const ROOM_SCRIPTS: Record<TourRoom, readonly [Script, Script]> = {
  library: [
    [
      [1, "What are you reading?"],
      [0, "A book about me. Tremendous book."],
      [1, "How does it end?"],
      [0, "I win. Then there's a sequel."],
      [1, "I'll wait for the quiet edition."],
    ],
    [
      [0, "Shh. It's a library."],
      [1, "Pop."],
      [0, "That's exactly what I mean."],
      [1, "...pop."],
      [0, "Quieter. Better. Thank you."],
    ],
  ],
  "pump-arcade": [
    [
      [0, "Nobody plays this game better than me. Nobody."],
      [1, "You've been dead for a minute."],
      [0, "Strategy, Whale. Watch."],
      [1, "You're holding it upside down."],
      [0, "And STILL top ten.", "cheer"],
    ],
    [
      [1, "Pop pop pop pop pop!"],
      [0, "How are you this fast?!", "rage"],
      [1, "Timing."],
      [0, "Forty clicks a second is not timing!"],
      [1, "Pop. New high score.", "cheer"],
    ],
  ],
  "candle-deck": [
    [
      [1, "The fire is so pretty."],
      [0, "The best fire. Very warm. Everyone's saying it."],
      [1, "I could put it out by accident."],
      [0, "Please don't. It's a beautiful fire."],
      [1, "I'll sit very still."],
    ],
    [
      [0, "Nice up here. Warm. Quiet."],
      [1, "Pop."],
      [0, "Was that you or the fire?"],
      [1, "Yes."],
    ],
  ],
  "park-bench": [
    [
      [0, "One day they'll name this bench after me."],
      [1, "It's a small bench. I'm a whale."],
      [0, "Then we'll build a bigger bench. Gold."],
      [1, "That's... actually very kind."],
      [0, "Biggest bench. You'll love it.", "cheer"],
    ],
    [
      [0, "I like trees. They grow without posting."],
      [1, "I like when birds go pop."],
      [0, "Birds go tweet."],
      [1, "Not the ones I know."],
    ],
  ],
  "dance-rug": [
    [
      [1, "Is this the right step?"],
      [0, "Beautiful step. Eleven out of ten.", "cheer"],
      [1, "I only know swaying! The floor is shaking!"],
      [0, "Keep swaying. The crowd loves it."],
    ],
    [
      [1, "Pop! Pop! Pop!", "cheer"],
      [0, "You ARE the beat!"],
      [1, "I am always the beat."],
      [0, "Okay, my turn. Nobody film this."],
    ],
  ],
  observatory: [
    [
      [0, "Look at that moon. Great moon."],
      [1, "It moves the tide. So do I."],
      [0, "We should put a tower on it."],
      [1, "Is there water up there?"],
      [0, "There will be. The best water."],
    ],
    [
      [0, "I can see my house from here."],
      [1, "We live here."],
      [0, "Right. It's a very good telescope."],
      [1, "Pop."],
    ],
  ],
};
