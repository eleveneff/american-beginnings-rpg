/* Level 9 lesson videos. Same format as s8-videos.js. All seven scrolls now have files in assets/video/<key>.mp4 with sidecar
   .srt/.vtt captions: 1-4 (Lexington, Concord, the Second Congress, Bunker Hill) since v3.4.x, 5-7 (Common Sense, Lee's Resolution and the
   Committee of Five, the Declaration of Independence) since v3.11. cueTimes come from the build plans; narration starts 0.5 s after each cue. */
(function () {
  var V = GAME_CONTENT.videos;
  V["s9-lexington"] = {
    title: "The Midnight Ride and Lexington Green",
    cueTimes: [0, 11.65, 20.57, 30.52, 38.12, 48.59], // narration starts 0.5 s after each cue
    cues: [
      "On **April 18, 1775**, General **Thomas Gage** sends troops to seize militia stores at **Concord**. Two lanterns in the **Old North Church** warn they are crossing by water.",
      "**Paul Revere** and **William Dawes** ride by different roads to spread the alarm. Dr. **Samuel Prescott** joins them on the road to Concord.",
      "A British patrol stops them. **Revere is captured**. **William Dawes** gets away, but does not reach Concord. **Samuel Prescott** jumps a stone wall and gets through.",
      "At dawn on **April 19**, about **70** men of the militia, under Captain **John Parker**, stand on **Lexington Green**.",
      "Major **John Pitcairn**'s regulars order them to disperse. A single shot rings out. No one knows who fired first. Then the regulars fire a volley, and charge.",
      "**Eight** Lexington men are killed, and ten are wounded. The regulars march on toward Concord. The war has begun."
    ],
    facts: [
      "Gage's written order told Lieutenant Colonel **Francis Smith** to seize and destroy stores, and not to plunder the inhabitants.",
      "The ride was a **team**, not one man. Prescott, not Revere, raised the alarm in Concord.",
      "Captain Parker's men were told not to fire unless fired upon.",
      "The first shot on the Green is still uncertain."
    ],
    check: [
      { q: "Who actually reached Concord and raised the alarm there?",
        choices: ["Dr. Samuel Prescott", "Paul Revere alone", "General Gage", "John Hancock"],
        explain: "Revere was captured; Dawes did not reach Concord." },
      { q: "How many Lexington militiamen were killed on the Green?",
        choices: ["Eight", "Seventy", "None", "About a thousand"],
        explain: "Ten more were wounded." }
    ]
  };
  V["s9-concord"] = {
    title: "The North Bridge",
    cueTimes: [0, 8.23, 16.1, 24.0, 31.58, 40.65], // narration starts 0.5 s after each cue
    cues: [
      "At **Concord**, militia gather on a ridge above the **North Bridge**. British soldiers search the town, but most of the stores are already hidden.",
      "Smoke from burning gun carriages makes the militia fear the town is on fire. They march down toward the bridge.",
      "The British fire, killing two militiamen. The militia fire back. Emerson later called it the **shot heard round the world**.",
      "The regulars turn back toward **Boston**. Militia fire from stone walls, trees, and houses all along the road.",
      "By nightfall, the British have lost about **73** killed, plus many wounded and missing. The colonists have lost about **49** killed.",
      "Thousands of militiamen from many towns surround Boston. The **siege of Boston** has begun."
    ],
    facts: [
      "Most of the stores at Concord had already been **hidden**. The British found little.",
      "Colonial leaders at the bridge included Colonel **James Barrett** and Major **John Buttrick**.",
      "The running fight passed back through Lexington and **Menotomy** (today Arlington).",
      "The siege of Boston began in the days after April 19."
    ],
    check: [
      { q: "Where did colonial militia fire on British regulars in Concord?",
        choices: ["The North Bridge", "Faneuil Hall", "Breed's Hill", "Carpenters' Hall"],
        explain: "That fight began the British retreat to Boston." },
      { q: "About how many British soldiers were killed on April 19, 1775?",
        choices: ["About 73 killed (plus many wounded and missing)", "Eight", "None", "About 1,000"],
        explain: "Colonial losses were about 49 killed and 39 wounded." }
    ]
  };
  V["s9-second-congress"] = {
    title: "The Second Continental Congress",
    cueTimes: [0, 12.98, 22.26, 30.69, 41.59, 49.81], // narration starts 0.5 s after each cue
    cues: [
      "On **May 10, 1775**, the **Second Continental Congress** opens in the **Pennsylvania State House** in Philadelphia, now called **Independence Hall**. Its bell will not be called the **Liberty Bell** until the eighteen thirties.",
      "The First Congress had met at **Carpenters' Hall** in **1774**, and agreed to meet again in May. Now the shooting has started.",
      "Many delegates still hope for peace. But **Massachusetts** is already at war, and Congress must decide what to do about it.",
      "On **June 15**, Congress chooses **George Washington** of Virginia to command a new **Continental Army**. A Virginian leading a New England army shows this is a cause for all the colonies.",
      "Washington takes command at **Cambridge** on **July 3**. He finds plenty of courage, but short enlistments, and very little powder.",
      "Congress sends the **Olive Branch Petition**. It is a last appeal to the king for peace. King **George the Third** will not receive it, and declares the colonies in **rebellion**. Independence is still a year away."
    ],
    facts: [
      "The king declared the colonies in **rebellion** after rejecting the Olive Branch.",
      "Congress was not yet ready, in 1775, to vote for independence.",
      "Choosing Washington was a political act of **union** as well as a military choice.",
      "The State House, not Carpenters' Hall, was the meeting place of the Second Congress."
    ],
    check: [
      { q: "Where did the Second Continental Congress meet?",
        choices: ["The Pennsylvania State House in Philadelphia (Independence Hall)", "Carpenters' Hall", "Faneuil Hall", "The Old South Meeting House"],
        explain: "The First Congress had met at Carpenters' Hall in 1774." },
      { q: "Whom did Congress choose as commander of the Continental Army?",
        choices: ["George Washington", "Thomas Gage", "Thomas Paine", "John Hancock"],
        explain: "He took command in Cambridge on July 3, 1775." }
    ]
  };
  V["s9-bunker-hill"] = {
    title: "The Battle of Bunker Hill (Breed's Hill)",
    cueTimes: [0, 10.81, 18.54, 26.43, 35.73, 44.9], // narration starts 0.5 s after each cue
    cues: [
      "On the night of **June 16, 1775**, colonial troops are told to fortify **Bunker Hill**. Instead, they dig an earthen fort on **Breed's Hill**, closer to Boston.",
      "At dawn, British warships open fire. General **William Howe** lands more than **2,000** regulars on the peninsula.",
      "**Charlestown** is set ablaze. The regulars climb the hill in the summer heat, through long grass, in heavy packs and wool coats.",
      "Tradition says the order was, don't fire until you see the whites of their eyes. It may have been **Prescott** or **Putnam**. The point was to save scarce powder.",
      "Close, deadly volleys throw back the first two assaults, but the defenders' powder is nearly gone. On the third attack, the British take the fort with the bayonet.",
      "It is a British victory, at a terrible cost: about **1,000** British killed or wounded, and over **400** colonists, including Dr. **Joseph Warren**."
    ],
    facts: [
      "The battle is still called Bunker Hill, but it was fought on **Breed's Hill**.",
      "The famous order is traditional; it is given to Colonel **William Prescott** or General **Israel Putnam**.",
      "The British could not easily afford another such \"victory.\"",
      "The battle did not end the **siege of Boston**. The war went on."
    ],
    check: [
      { q: "Where was the Battle of Bunker Hill actually fought?",
        choices: ["On Breed's Hill, closer to Boston than Bunker Hill", "On Bunker Hill, exactly as planned", "On Lexington Green", "At the North Bridge"],
        explain: "The troops were told to fortify Bunker Hill but dug in on Breed's Hill." },
      { q: "Why did the British take the hill on the third assault?",
        choices: ["The colonial defenders ran out of powder", "The militia ran away at the first shot", "Washington ordered a retreat", "A storm flooded the redoubt"],
        explain: "It was a costly British victory: about 1,000 British killed or wounded." }
    ]
  };
  V["s9-common-sense"] = {
    title: "Common Sense",
    cueTimes: [0, 10.08, 19.7, 29.95, 39.73, 47.96], // narration starts 0.5 s after each cue
    cues: [
      "On **January 10, 1776**, a Philadelphia printer, **Robert Bell**, publishes a short pamphlet. Its title is **Common Sense**, and it carries no author's name.",
      "Its author is **Thomas Paine**, an English immigrant who reached Philadelphia only in 1774, with a letter of introduction from **Benjamin Franklin**.",
      "Paine writes in plain words that ordinary people can follow. A king who rules by birth, he says, is absurd. And a small island should not rule a whole continent.",
      "He argues that it is time to break with Britain and form an independent **republic**, a government with no king. He calls the British king the **royal brute of Britain**.",
      "**Common Sense** sells about **100,000** copies in its first three months, and is read aloud in taverns, camps, and homes.",
      "**Loyalists** call Paine a dangerous radical. But Common Sense has changed the question. It is no longer how to win English rights, but whether to remain under the king at all."
    ],
    facts: [
      "Paine was not a delegate in Congress; his pamphlet moved **public opinion**.",
      "A **republic** is a government without a king, based on law and the people.",
      "Many colonists were still hoping for peace when the pamphlet appeared.",
      "In 1775 Paine had already written an essay against **slavery** and the slave trade."
    ],
    check: [
      { q: "Who wrote Common Sense?",
        choices: ["Thomas Paine, an English immigrant", "Thomas Jefferson", "John Adams", "Benjamin Franklin"],
        explain: "It appeared in January 1776." },
      { q: "What did Common Sense argue the colonies should do?",
        choices: ["Become an independent republic and break with the king", "Send another Olive Branch Petition", "Pay the Stamp Tax", "Let only Massachusetts fight"],
        explain: "Paine said an island should not rule a continent." }
    ]
  };
  V["s9-decision"] = {
    title: "Lee's Resolution and the Committee of Five",
    cueTimes: [0, 11.45, 22.7, 32.81, 43.17, 52.66], // narration starts 0.5 s after each cue
    cues: [
      "On **June 7, 1776**, **Richard Henry Lee** of Virginia offers a resolution: these United Colonies are free and independent states, and ought to be. **John Adams** seconds it.",
      "Some delegates are not ready. Congress puts off the final vote until July, so that wavering colonies can come along. Meanwhile, it names a **Committee of Five** to draft a declaration.",
      "The five are **Thomas Jefferson**, **John Adams**, **Benjamin Franklin**, **Roger Sherman**, and **Robert Livingston**. Together, they ask Jefferson to write the first draft.",
      "Jefferson is only **33**. In a rented room in Philadelphia, he writes the draft in about two and a half weeks. Adams and Franklin suggest changes.",
      "On **July 2**, Congress votes for independence. Twelve colonies vote yes. New York holds back, and approves it a week later.",
      "**John Adams** writes to his wife **Abigail** that July 2 will be celebrated for generations, with parades, bonfires, and fireworks. He is right about the celebration, but two days off on the date."
    ],
    facts: [
      "The vote of **July 2** made the United States; **July 4** is the day Congress adopted the Declaration that explained the vote.",
      "Jefferson later called the Declaration \"an expression of the American mind,\" setting down beliefs Americans already shared.",
      "Lee's words were the formal claim to nationhood.",
      "Adams wanted a Virginian to draft the paper so the cause looked continental, and he thought Jefferson wrote better."
    ],
    check: [
      { q: "Who offered the June 7, 1776, resolution for independence?",
        choices: ["Richard Henry Lee of Virginia", "Thomas Paine", "John Hancock", "Paul Revere"],
        explain: "Congress then named a committee to draft a declaration." },
      { q: "On which date did Congress vote for independence?",
        choices: ["July 2, 1776", "July 4, 1776", "June 7, 1776", "April 19, 1775"],
        explain: "July 4 is when Congress adopted the Declaration that explained the vote." }
    ]
  };
  V["s9-declaration"] = {
    title: "The Declaration of Independence",
    cueTimes: [0, 11.39, 21.83, 30.15, 38.07, 47.27], // narration starts 0.5 s after each cue
    cues: [
      "On **July 4, 1776**, Congress adopts the Declaration of Independence. **John Hancock**, the president of Congress, and its secretary, **Charles Thomson**, authenticate the text.",
      "That night, the printer **John Dunlap** prints about **200** copies as a **broadside**, a single large sheet. John Hancock sends them out to the states and to Washington's army.",
      "The preamble declares that all men are **created equal**, and have **unalienable rights**: life, liberty, and the pursuit of happiness.",
      "Governments, it says, get their just powers from the **consent of the governed**. When a government destroys these rights, the people may change it.",
      "Hard truth: **Jefferson himself enslaved people**. His draft blamed the king for the slave trade, but Congress struck that passage out, and slavery went on.",
      "Most delegates sign the parchment copy on **August 2**. They pledge their lives, their fortunes, and their sacred honor. If the war is lost, they could be tried as **traitors**."
    ],
    facts: [
      "Most delegates signed the formal parchment copy on **August 2**, not on July 4.",
      "About **56** men signed. Many **Loyalists** still sided with the king.",
      "About **one in five** people in the colonies was enslaved in 1776. Jefferson enslaved more than 600 people over his life.",
      "The promise of equality is the nation's standard, and 1776 did not yet live up to it."
    ],
    check: [
      { q: "According to the Declaration, governments derive their just powers from what?",
        choices: ["The consent of the governed", "The king's divine right", "The richest landowners", "The British Parliament"],
        explain: "That is the heart of the American idea of self-government." },
      { q: "What happened to Jefferson's clause blaming the king for the slave trade?",
        choices: ["Congress struck it out", "It became the first amendment", "George III agreed to it", "It opened the preamble"],
        explain: "South Carolina, Georgia, and some New England merchants would not accept it." }
    ]
  };
  var A = { lexington: "s9-lexington", concord: "s9-concord", congress2: "s9-second-congress", bunker: "s9-bunker-hill", sense: "s9-common-sense", decision: "s9-decision", declaration: "s9-declaration" };
  GAME_CONTENT.videoAttach.s9 = A;
  GAME_CONTENT.sections.forEach(function (s) {
    if (s.id !== "s9") return;
    s.lessons.forEach(function (l) {
      var key = A[l.topic], v = key && V[key]; if (!v) return;
      l.videoKey = key; v.section = s.id; v.topic = l.topic;
      v.check.forEach(function (c, i) {
        c.id = key + "-q" + (i + 1); c.topic = l.topic; c.type = "mc"; c.fromVideo = key;
        if (!s.questions.some(function (q) { return q.id === c.id; })) s.questions.push(c);
      });
    });
  });
})();
