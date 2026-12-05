# The "four types of people" and the 3-second stranger: frameworks and evidence for the event page

Research report for the dalat.app event-page design ritual. Written 2026-12-01 UTC (2 Dec in Đà Lạt).
Scope: web research only. The repo was not read. The only local material used is `CONTEXT.md`, the owner's screenshot 1, and the live captures listed in it (`live-fold.png`, `live-text.txt`, `event.html`).

How to read the evidence grades used throughout:

- **[R]** peer-reviewed research.
- **[I]** industry research with a disclosed data set or method (NN/g eyetracking, Chartbeat, Google).
- **[P]** practitioner method or opinion, no controlled evidence.
- **[F]** folklore: widely repeated, no traceable study.

How to read the quotes: three documents were read directly as PDFs (McCarthy 1990, the Herrmann communication tool, the Bradford 4MAT handout), so those quotes are exact. Every other quote was extracted through an automated fetch-and-summarise tool. Re-check any of those against the page before printing it in a permanent document.

---

## 0. The short version

1. **The owner is remembering the "What / Why / How / Who" family of four-quadrant typologies.** At least four frameworks assign one of those four question words to each of four "types of people": the Eisenberg buyer modalities (web conversion), the popular DISC mapping, Merrill and Reid's Social Styles as taught in sales, and Herrmann's Whole Brain model. A fifth, McCarthy's 4MAT, uses Why / What / How / What if.
2. **Best fit: the Eisenberg buyer modalities**, because it is the only one built for persuading visitors on a web page, and it contains all three remembered questions. The owner's exact wording, though, is closest to the popular DISC version ("what's in it for me?", "who's going to be at this meeting?") and to 4MAT ("How does this work?" is McCarthy's own phrase). The memory is most likely a blend.
3. **The forgotten question is "Why?"** It carries two meanings across the frameworks: "why this one, why now?" and "why should I believe it?". 4MAT adds a genuine fifth: "What if?".
4. **The types are not research.** The frameworks disagree about which "type" owns which question, the population percentages are unsourced, and the underlying personality and learning-style theories have weak or contested evidence. The four questions are stable across all of them. **Design for the questions, not the types.** Every visitor asks all of them, in a different order and with different patience.
5. **"Everything in 3 seconds" is not physically available.** In 3 seconds a person gets an aesthetic verdict, the gist of one image, and roughly 12 words. Recommended reframe, a layered contract: 3 seconds for *what, when, where, cost, vibe and where to tap*; 10 seconds for *why* and *who*; on demand for *how* and *what if*.
6. **The current page breaks the Zalo link's promise.** The link preview is a photo of people around a table with the title on it. The first screen after the tap has no image at all, about 49 words, the title three times, no price and no people (details in section 3.1).

---

## 1. Framework comparison

### 1.1 The owner's three remembered questions

| Tag | Owner's words | Plain meaning |
|---|---|---|
| A | "what's in it for me" | benefit to me |
| B | "how does that work" | mechanics, process |
| C | "who else is going there" | other people |
| ? | "maybe I forgot" | at least one more |

### 1.2 Candidate frameworks, described faithfully

#### (1) Eisenberg buyer modalities: Competitive, Spontaneous, Methodical, Humanistic

- **Authors and source.** Bryan and Jeffrey Eisenberg. Bryan Eisenberg writes that he and his brother first labelled the four types in 2001 in *Persuasive Online Copywriting* as Driver, Amiable, Expressive and Analytical, and renamed them later ([ClickZ, 26 Jul 2013](https://clickz.com/?p=37138)). Most secondary sources credit *Waiting for Your Cat to Bark?* (2006) ([Crazy Egg](https://www.crazyegg.com/blog/4-buyer-modalities), [CXL](https://cxl.com/blog/buyer-modalities-are-totally-meaningless/)); one credits *Call to Action* ([MarTech, 2015](https://martech.org/sell-competitive-buyer)). Attribution of the book is inconsistent across sources.
- **Structure.** Two axes: decision pace (fast or slow) and orientation (logical or emotional). In Eisenberg's words: Competitive is "Fast-paced decision-making, logically oriented"; Spontaneous is "Fast-paced decision-making, emotionally oriented"; Humanistic is "Slow-paced decision-making, emotionally oriented"; Methodical is "Slow-paced decision-making, logically oriented" ([ClickZ](https://clickz.com/?p=37138)).
- **The questions**, as CXL reports them ([CXL, Shanelle Mullin, 26 May 2016](https://cxl.com/blog/buyer-modalities-are-totally-meaningless/)):
  - Competitive: "What's the bottom line?"
  - Spontaneous: "Why should I choose you now?"
  - Methodical: "How does your product work?"
  - Humanistic: "Who has already used your solution to solve my problem?"
- **Root question.** Eisenberg: "At the most fundamental level, all people are motivated by a single, critical question: what's in it for me (WIIFM)?" and "Their dominant personality types strongly influence how they ask that question" ([ClickZ](https://clickz.com/?p=37138)). In the original framing, *what's in it for me* is not one of the four. It is the question all four are versions of.
- **On-page behaviour** (Eisenberg's eyetracking commentary, same article): "The Competitive user quickly scans and skims everything"; the Methodical approach "was to look everywhere: active window, left navigation, right-hand column, above the fold, below"; Spontaneous users "focus on the interactive features before leaving because you didn't engage them quickly enough"; one user type is "attracted to the human elements of a page".
- **Lineage.** Based on Keirsey's four temperaments, which derive from Myers-Briggs and Jung ([CXL](https://cxl.com/blog/buyer-modalities-are-totally-meaningless/)).
- **Evidence status: [P].** CXL's critique: "Buyer modalities are meaningless and personality models as a whole are extremely difficult to apply to online marketing and optimization", and "In trying to appeal to all of the buyer modalities, you risk appealing to none." The widely quoted shares (Competitive 5–10%, Methodical 45%, Humanistic 10–15%, Spontaneous 25–35%) are attributed to the Eisenbergs with no data source ([CXL](https://cxl.com/blog/buyer-modalities-are-totally-meaningless/), [Crazy Egg](https://www.crazyegg.com/blog/4-buyer-modalities)). Treat the percentages as **[F]**.

#### (2) DISC, popular "question word" version: D = What, I = Who, S = How, C = Why

- **Source of the model.** William Moulton Marston, *Emotions of Normal People* (1928). Marston never built an assessment; the instruments are later commercial products ([History of DiSC excerpt](https://www.discprofile.com/media/doc/ed/manual/History-of-DiSC-Excerpt.pdf), as summarised in search results).
- **Source of the question mapping.** Training and vendor material, not Marston. Extended DISC (Christina Bowser, 11 Apr 2017) gives ([source](https://www.extendeddisc.org/blog/questions-disc-profiles-ask/)):
  - D-style, "what": "what's the bottom line?" or "what's in it for me?"
  - I-style, "who": "who's going to be at this meeting?" or "who else is using this?"
  - S-style, "how": "how are we doing to do this?" or "how is this going to impact us?" (typo in the original)
  - C-style, "why": "why does it work this way?" and "why is that step necessary?"
- **Evidence status: [P]** for the model as used in training, **[F]** for the question mapping (a vendor heuristic).
- **Note.** This is the closest wording match to the owner's memory: "what's in it for me?" and "who's going to be at this meeting?" both appear verbatim.

#### (3) Social Styles (Merrill and Reid), as taught in sales: Driver = What, Expressive = Who, Amiable = Why, Analytical = How

- **Source.** David W. Merrill and Roger H. Reid, *Personal Styles & Effective Performance* (1981) ([Routledge listing](https://www.routledge.com/Personal-Styles--Effective-Performance/Merrill-Reid/p/book/9780801968990)). Two axes, assertiveness and responsiveness ([Changing Minds](https://changingminds.org/explanations/preferences/social_styles.htm)).
- **The question mapping** comes from a sales textbook, not from the 1981 book: section headings "Analyticals: They Want to Know 'How'", "Drivers: They Want to Know 'What'", "Amiables: They Want to Know 'Why'", "Expressives: They Want to Know 'Who'" ([*The Power of Selling*, section 3.2](https://saylordotorg.github.io/text_the-power-of-selling/s06-02-putting-adaptive-selling-to-wo.html), which cites Merrill and Reid via Weitz, Castleberry and Tanner, *Selling: Building Partnerships*, 2009).
- **Link to (1).** Driver, Amiable, Expressive and Analytical are the names the Eisenbergs say they used in 2001 before renaming. The buyer modalities are a web-era rewording of this model.
- **Evidence status: [P].**

#### (4) Herrmann Whole Brain model (HBDI): A = What, B = How, C = Who, D = Why

- **Source.** Ned Herrmann; now Herrmann Global. Herrmann's own material calls the quadrants a metaphor, not a map of the brain ([Herrmann help centre](https://www.thinkherrmann.com/help_center/what-do-the-four-hbdi-quadrants-mean), as summarised in search results).
- **Primary document read directly:** "Whole Brain Communication Tool" (© 2023 Herrmann Global) ([PDF](https://www.thinkherrmann.com/hubfs/Whole%20Brain%C2%AE%20Communication%20Tool.pptx%20(1).pdf)). Exact text: "At a minimum, for every communication, make sure to incorporate the What, Why, Who and How". Selected lines per quadrant:
  - A / WHAT: "Key data points they need to know", "Research that backs up what you're saying".
  - B / HOW: "How much time is needed", "When and where events will occur", "How many people are involved", "Providing a plan for action/next steps".
  - C / WHO: "Who has used this", "How others feel about it", "Telling real customer stories", "Making sure everyone knows each other".
  - D / WHY: "Why this is important to them", "Where this fits in the big picture", "Using conceptual, big-picture visuals".
- **Evidence status: [P].** Validity studies are mostly publisher-hosted; the hemisphere-dominance premise has been criticised as pop psychology (Terence Hines, cited via [Wikipedia](https://en.wikipedia.org/wiki/Herrmann_brain_dominance_instrument); secondary).

#### (5) 4MAT: Why? What? How does this work? What if?

- **Source.** Bernice McCarthy. Primary document read directly: "Using the 4MAT System to Bring Learning Styles to Schools", *Educational Leadership*, October 1990, p. 31 onward ([PDF](https://files.ascd.org/staticfiles/ascd/pdf/journals/ed_lead/el_199010_mccarthy.pdf)). Exact text: "In 1972, I developed the 4MAT System to help teachers organize their teaching based on differences in the way people learn." She bases it on David Kolb, Jung, Piaget, Dewey and hemisphere research. Her book *The 4MAT System* is cited in the article's footnote as 1981 and 1987; other sources give 1980.
- **The four learners and their questions.** Exact text: "Quadrant One becomes devoted to the question *Why?* Quadrant Two becomes *What?*, Quadrant Three, *How does this work?*, and Quadrant Four, *If?*"
  - Type One, Imaginative: "They work for harmony and need to be personally involved. They seek commitment and are interested in people and culture."
  - Type Two, Analytic: "They need to know what the experts think."
  - Type Three, Common Sense: "they need to know how things work."
  - Type Four, Dynamic: "learning by trial and error", "risk-takers".
- **Use in presentations and selling.** A UK training handout presents it as four kinds of listener who "ask four different questions", and gives a sales script: "This is why you would want to know what we can do for you. This is what we can actually do for you. Here are the details. This is how it will work for you. [...] And these are the consequences if you do and the consequences if you don't." ([Bradford VTS handout, Jan 2012](https://bradfordvts.co.uk/wp-content/onlineresources//teaching-learning/tutorial-theory/4MAT%20model%20to%20present%20or%20teach.pdf), read directly). Copyblogger applied it to web content in 2007 ([Brian Clark](https://copyblogger.com/?p=307)).
- **Errors in the folklore around it.** The handout says 4MAT "is based on NLP and the work of David Kolb"; McCarthy's own account names Kolb and others and does not mention NLP. The handout and Copyblogger both give "35% / 22% / 18% / 25%" as the share of each style "in the US population" with no source: **[F]**.
- **Evidence status.** The cycle is **[P]** as a sequencing device. The claim that people *are* one of four learning types is not supported: "at present, there is no adequate evidence base to justify incorporating learning-styles assessments into general educational practice" ([Pashler, McDaniel, Rohrer and Bjork 2008](https://pubmed.ncbi.nlm.nih.gov/26162104/)) **[R]**.

#### (6) Related, but not the framework: Krug's four first-visit questions

Steve Krug's *Don't Make Me Think* says a home page must answer, at a glance: "What is this?", "What do they have here?", "What can I do here?", "Why should I be here and not somewhere else?" (reported by [University of St Andrews digital communications](https://digitalcommunications.wp.st-andrews.ac.uk/2021/11/03/dont-make-me-think/); exact wording not checked against the book). These are four questions of one visitor, not four types of people, and none is "who". They matter for section 3.

#### (7) Considered and set aside

- **Bartle's player types** (Achievers, Explorers, Socialisers, Killers; [Bartle 1996](https://mud.co.uk/richard/hcds.htm)). Four types, and Socialisers care who else is there, but it is not built on questions and contains nothing like "what's in it for me" or "how does it work". Useful later for the games feature, not here.
- **Keirsey temperaments, Myers-Briggs, Hippocrates' humours.** Ancestors of (1), not question-based.
- **Sinek's Golden Circle** (Why, How, What). Three, not four; about organisations, not audience types.

### 1.3 Match against the owner's memory

| Framework | A "what's in it for me" | B "how does that work" | C "who else is going" | Score | What it says the owner forgot |
|---|---|---|---|---|---|
| Eisenberg buyer modalities | Root question of all four types; closest single type is Competitive, "What's the bottom line?" | Methodical, "How does your product work?" | Humanistic, "Who has already used your solution to solve my problem?" | 3 of 3 | Spontaneous: "Why should I choose you now?" |
| DISC, popular mapping | D: "what's in it for me?" (verbatim) | S "how are we going to do this?"; C "why does it work this way?" | I: "who's going to be at this meeting?", "who else is using this?" | 3 of 3 | C: "Why?" (reasons, proof, detail) |
| Social Styles, sales version | Driver, "What" | Analytical, "How" | Expressive, "Who" | 3 of 3 at question-word level | Amiable: "Why" (trust, relationship, purpose) |
| Herrmann Whole Brain | D quadrant: "Why this is important to them" | B quadrant, "How" | C quadrant: "Who has used this" | 3 of 3 at question-word level | A: "What" (facts, data) |
| 4MAT | Type One, "Why?" (personal meaning) | Type Three, "How does this work?" (verbatim) | No "who" question; Type One is "interested in people and culture" | 2 of 3 | "What?" and "What if?" |
| Krug's four questions | "Why should I be here and not somewhere else?" | "What can I do here?" | none | 1 to 2 of 3 | "What is this?" |

### 1.4 Verdict

- **Which one fits best.** The Eisenberg buyer modalities. It is the only candidate designed for web pages and conversion, it contains all three remembered questions, and it names *what's in it for me* as the root that the four types each ask in their own way.
- **Honest qualification.** Four frameworks fit at the level of question words. They are closely related: the Eisenbergs' first names for their types were the Social Styles names, and the popular DISC mapping is the same grid. The owner's phrasing mixes sources. It is not possible to say from the brief which one the owner originally met.
- **The missing question.** In every member of the What / Why / How / Who family, the owner's three cover What (as "what's in it for me"), How and Who. The fourth is **Why**. Its meaning shifts by framework:
  - Eisenberg, Spontaneous: *why this one, why now?* (urgency, excitement).
  - DISC C-style: *why does it work this way, why is that step necessary?* (proof, reasons).
  - Social Styles, Amiable: *why, and can I trust you?* (relationship, safety).
  - Herrmann D quadrant: *why does this matter?* (big picture).
- **A real fifth.** 4MAT's "What if?" (consequences, variations, trying it out). No member of the Who-family has it. For an event it becomes: *what if I come alone, what if I can't make it, what happens after I tap?*

### 1.5 Why the "types" should not drive the design

The same question word is assigned to different personalities depending on who is selling the framework:

| Question | Eisenberg | DISC (popular) | Social Styles (sales) | Herrmann | 4MAT |
|---|---|---|---|---|---|
| What | Competitive (fast, logical) | D | Driver | A, analytical | Type Two, Analytic |
| Why | Spontaneous (fast, emotional) | C (careful, analytical) | Amiable (slow, relational) | D, experimental | Type One, Imaginative |
| How | Methodical (slow, logical) | S | Analytical | B, practical | Type Three, Common Sense |
| Who | Humanistic (slow, emotional) | I (fast, sociable) | Expressive (fast, sociable) | C, relational | none |
| What if | none | none | none | none | Type Four, Dynamic |

"Why" is the impulsive buyer in one framework and the cautious analyst in another. "Who" is the slow, careful humanist for the Eisenbergs and the fast, talkative extrovert in DISC. A typology whose members cannot agree on who asks what is not a reliable model of people. The questions themselves appear in all of them. Combined with the evidence notes above (CXL's critique **[P]**, Pashler et al. **[R]**), the defensible position for the permanent design document is:

> **Four (plus one) questions, zero types.** The page must answer What, Why, Who, How and What-if. Any visitor may ask any of them first. The "types" are a memory aid for the team and a way to recruit varied test participants, never a claim about users.

---

## 2. Recommended model: five questions an event page must answer

The root question, from Eisenberg, sits above all five: **"Is this for me?"** Each question below is one way of asking it.

The time budgets are **design targets derived from the evidence in section 5**, not measurements of dalat.app visitors. "Now" columns describe the live signed-out page as captured in `live-text.txt` and `live-fold.png`.

### Q1. WHAT is this? (orientation)

| | |
|---|---|
| **Inner monologue** | "What did I just open? A party? An ad? When and where? Does it cost money?" |
| **Who asks first** | Everyone. Eisenberg's Competitive ("What's the bottom line?"), Krug's "What is this?" |
| **Content that answers it** | One real image that shows the event; the event name once; when, in human terms first ("Tonight · 6–9 PM") and the calendar date second; where, short form (venue and area); price ("Free"). For the specimen that is five facts: bonfire social evening, tonight 6–9 PM, Tiệm Ăn Nhà Làm in central Đà Lạt, free. |
| **Time they give** | 0–3 seconds, without scrolling. |
| **Proof needed** | Consistency with the link preview they tapped (same image, same title). A real photograph or the organiser's poster, never filler: users look at images that carry information and ignore decorative ones ([NN/g](https://www.nngroup.com/articles/photos-as-web-content/)) **[I]**. If the image is AI-generated it must say so (project rule, `AGENTS.md`). |
| **Now** | Name, venue, full postal address, date and time are on the first screen as text. No image. "Free" appears only in the third paragraph of the description, below the join button and the games block. The date is absolute ("Wednesday, December 2, 2026"); the visitor has to work out that it is tonight. |

### Q2. WHY should I go? (what's in it for me, why this one, why tonight)

| | |
|---|---|
| **Inner monologue** | "What do I get out of it? Is it better than staying in? Why tonight?" |
| **Who asks first** | Eisenberg's Spontaneous ("Why should I choose you now?"); 4MAT Type One; Herrmann D ("Why this is important to them"). |
| **Content that answers it** | Two or three concrete benefits in nouns, not adjectives. Specimen: sit round a real fire; free roasted corn and sweet potatoes; meet locals and international visitors; casual Vietnamese–English games, all levels. Honest timing: "tonight", and "every Wednesday, next one Dec 9" as the low-pressure fallback. |
| **Time they give** | By 10 seconds. "To gain several minutes of user attention, you must clearly communicate your value proposition within 10 seconds" ([Nielsen 2011](https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/)) **[I]**. |
| **Proof needed** | Photos of the previous edition showing the fire, the food, the people (the Nov 28 gallery exists). Specifics that could be checked. Only true urgency: fake countdowns and invented scarcity are documented deceptive patterns ([Mathur et al. 2019](https://arxiv.org/abs/1907.07032)) **[R]**. |
| **Now** | The benefits are in a three-paragraph description placed after the button and the games block, truncated with "Read more". The poster, which carries the benefits visually, comes after that. |

### Q3. WHO else is going? (and who is behind it)

| | |
|---|---|
| **Inner monologue** | "Who will be there? People like me? Will I be the only stranger? Who is this Ami? Is this real?" |
| **Who asks first** | Eisenberg's Humanistic ("Who has already used your solution?"); DISC I ("who's going to be at this meeting?"); Herrmann C ("Who has used this", "How others feel about it"). |
| **Content that answers it** | Faces and first names of people going, with the count; the host with a face, a line about them and their track record (weekly series, how many editions); who it tends to attract ("locals and international friends" is the organiser's own phrase); photos of last time; for the curious, a tap through to a person's public profile and the other events they went to. |
| **Time they give** | A glance signal inside the first screen (3–5 seconds). Detail is on demand, and the people who care will spend real time here: visitors who survive the first 10–30 seconds stay much longer ([Nielsen 2011](https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/)) **[I]**. |
| **Proof needed** | Real, recent, identifiable people. One identifiable person moves people more than a statistic ([Small, Loewenstein and Slovic 2007](https://www.andrew.cmu.edu/user/gl20/GeorgeLoewenstein/Papers_files/pdf/SympathyCallousness.pdf)) **[R]**, and people are drawn to those similar to themselves ([McPherson, Smith-Lovin and Cook 2001](https://doi.org/10.1146/annurev.soc.27.1.415)) **[R]**. Applying both to an attendee list is an inference, not a tested result. |
| **Why it matters for events in particular** | People hold back from enjoyable public activities when alone, mainly because they expect others to judge them ([Ratner and Hamilton 2015](https://ideas.repec.org/a/oup/jconrs/v42y2015i2p266-283..html)) **[R]**. Whether an invitee attends depends on their ties to the other invitees and on how they read the event ([Huang, Wang and Yuan, CSCW 2014](https://arxiv.org/abs/1311.0663)) **[R]**, interview study, n = 31. Socialising is one of the established motives for attending festival events ([Crompton and McKay 1997](https://scilit.com/publications/470b386844ffc604f4e232414dbf0a49)) **[R]**, secondary summaries only. |
| **Guardrails** | See section 5.8 on low numbers and section 5.9 on creepiness. |
| **Now** | Signed out: "Sign in to see who's attending", below the gallery. No count, no faces. The one audience that most needs this answer gets nothing. The host appears as "Organized by Ami" with a default avatar, lower still. |

### Q4. HOW does it work? (mechanics and logistics)

| | |
|---|---|
| **Inner monologue** | "What actually happens? Do I need to book? What do I bring? How do I get there? Do I need to speak Vietnamese? Is anything paid?" |
| **Who asks first** | Eisenberg's Methodical ("How does your product work?"); 4MAT Type Three ("How does this work?"); Herrmann B ("When and where events will occur", "How many people are involved"). |
| **Content that answers it** | The evening as a short sequence (arrive from 6, sit round the fire, team games, food); what to bring ("wear something warm"); cost in full (entry free, food listed as free; say plainly if drinks are paid, once confirmed); language and level; exact address, map, directions; how joining works and what happens after the tap; add to calendar; the games block ("Clue Duel", team captains) explained in one line. |
| **Time they give** | 30 seconds to several minutes, but only if the structure lets them scan. This reader "look[s] everywhere" ([Eisenberg](https://clickz.com/?p=37138)) **[P]**. |
| **Proof needed** | Precision and agreement. Every fact must say the same thing in the poster, the description and the structured fields. |
| **Known conflict in the specimen** | The poster says "DM to reserve and get the address" and "Limited spots". The page shows the address publicly and offers a join button. A careful reader will notice. The design needs a rule for which source wins when poster text and page data disagree. |
| **Now** | Scattered: address at the top, games block mid-page with no explanation, "Wear something warm" at the end of the description. |

### Q5. WHAT IF, and what next? (risk and action)

| | |
|---|---|
| **Inner monologue** | "What if I turn up alone? What if I say yes and can't come? What if it's full? What happens when I tap this? Do I have to make an account?" |
| **Who asks first** | 4MAT Type Four ("If?"); the sales version: "the consequences if you do and the consequences if you don't". Every visitor asks it at the moment of deciding. |
| **Content that answers it** | One primary action whose label names the outcome; next to it, the reassurance that removes the last doubt (free, can change your mind, next date if tonight doesn't work); secondary actions that are clearly secondary (interested, save, share, calendar); a visible way to reach the host. |
| **Time they give** | No reading budget. This is read at the instant of decision, so it must sit beside the button, and the button must always be reachable. |
| **Proof needed** | A reversible commitment that is visibly reversible ("Change RSVP" exists for signed-in users); the series dates as a fallback (Dec 9, 16, 23 exist); nothing that looks like a trap. |
| **Do not invent** | "Most people come alone", a rain plan, capacity numbers: use only if the organiser confirms them. |
| **Now** | The only action is "SIGN IN TO JOIN", which names the obstacle rather than the outcome and gives no hint of what happens next. Whether Google sign-in works at all inside Zalo's in-app browser is untested (see Unverified). |

### 2.1 One-line summary of the model

| # | Question | Budget | Lives where | Proof |
|---|---|---|---|---|
| 1 | WHAT is this? | 3 s | first screen, dominant | real image, matches the link preview |
| 2 | WHY should I go? | 10 s | first screen or first flick | concrete nouns, last edition's photos |
| 3 | WHO else is going? | glance in 3–5 s, depth on demand | glance on first screen, section below | real faces, names, host |
| 4 | HOW does it work? | 30 s or more, scannable | below, under clear headings | precise, consistent facts |
| 5 | WHAT IF, what next? | at the moment of deciding | beside the persistent action | reversible, honest |

---

## 3. The 3-second contract

### 3.1 Baseline: what the stranger gets today

Measured from `CONTEXT.md` evidence. Pixel figures are my approximations from the owner's screenshot 1 (1320 × 2868 device pixels, taken as 440 × 956 CSS px at 3×).

- **The promise made in Zalo.** The page's `og:image` is a 1200 × 630 crop of the crowd photo (people around a table, one taking a selfie) with the title "Bonfire Night + Language Exchange and Games" and "Wed, Dec 2 · 6:00 PM · Tiệm Ăn Nhà Làm" overlaid. `og:description` begins "Join Ami for a cozy evening around the fire. Meet locals and international friends, share stories, and enjoy free grille..." (from `event.html`, line 12; image fetched from the `og:image` URL). The poster's own baked-in date line shows through under the overlay, so the date appears twice in the image.
- **The first screen after the tap.** No image. About 49 words of text (my count from `live-fold.png`). The event title appears three times: Zalo's title bar, the breadcrumb, the heading. No price. No people. One yellow button reading "SIGN IN TO JOIN".
- **Space.** Roughly 200 CSS px, about a fifth of the screen, is used before any event content: about 99 px of status bar and Zalo title bar, then about 102 px of site header and section tabs. The event name starts about 29% of the way down. The button sits about 68–73% of the way down.
- **Reading cost.** 49 words at 238 words per minute is about 12 seconds of reading, before any time spent finding where to look.
- **Scent break.** The visitor tapped a picture of people. They landed on a dark screen of text. Information scent theory predicts this exact failure: a landing page must "give enough context in the first screenful to show users they're in the right place", and "whenever you promise something with a label or an image, you will deliver" ([NN/g](https://www.nngroup.com/articles/information-scent/)) **[I]**.

### 3.2 What 3 seconds can physically hold

| Capacity | Figure | Source | Grade |
|---|---|---|---|
| Aesthetic verdict | formed within 50 ms and consistent with longer viewing | [Lindgaard et al. 2006](https://tandfonline.com/doi/abs/10.1080/01449290500330448) | R |
| What drives that verdict | low visual complexity and a familiar layout rate best, from 17 ms | [Tuch et al. 2012](https://research.google/pubs/pub38315/) | R |
| Image meaning | above chance at 13 ms per picture | [Potter et al. 2014](https://pubmed.ncbi.nlm.nih.gov/24374558/) | R |
| Text | 238 words per minute silent reading, so about 4 words per second, **about 12 words in 3 s**, 20 in 5 s, 40 in 10 s | [Brysbaert 2019](https://doi.org/10.1016/j.jml.2019.104047); arithmetic mine | R, derived |
| Understanding the page's purpose | keeps improving across the first 10 s | [Kuric et al. 2023](https://smashingmagazine.com/2023/12/five-second-testing-case-study) | R |

Consequence: an image can deliver its message inside the budget; a paragraph cannot. "Understand everything in 3 seconds" has to mean "understand what this is and where to go next in 3 seconds".

### 3.3 The contract

**In 3 seconds, without scrolling, on a 390 × 844 screen inside Zalo's in-app browser, a stranger can say what this is, when, where, that it is free, and what to tap.**

Visual priority, highest first:

1. **The image.** The poster or a real photo of the event, the largest thing on the screen, the same picture family as the link preview. It answers What and the mood, and with faces in it, begins to answer Who.
2. **The event name, once.**
3. **When, in human terms.** "Tonight · 6–9 PM", with the calendar date secondary.
4. **Where, short.** Venue and area. The full postal address is one tap or one scroll away.
5. **Price.** "Free" as its own visible fact, not a sentence in a paragraph.
6. **A Who signal.** A small row of faces with a count, or the host's face when the count is low. Visible signed out.
7. **One primary action.** The only use of the yellow. Its label names the outcome. Always reachable.
8. **A scroll cue.** Something visibly cut off at the bottom edge. Layouts that look complete create "false floors" and people stop ([NN/g](https://www.nngroup.com/articles/page-fold-manifesto/)) **[I]**.
9. **Whose page this is.** A small dalat.app mark for trust. Site navigation is not a first-screen priority for someone who arrived for one event.

Budgets (design targets):

- **Words:** about 12 must-read words in items 2–5. Specimen: "Bonfire Night + Language Exchange and Games" (6) + "Tonight · 6–9 PM" (3) + "Tiệm Ăn Nhà Làm" (4) + "Free" (1) = 14. That is slightly over, which is an argument for letting the poster carry the name, or for a shorter display title. A decision for the designers.
- **Repetition:** each fact once.
- **Actions:** one primary. Everything else is visibly secondary.
- **Chrome:** design to the height that is left after the in-app browser's bar, not to the full device height.

Rules that follow from project constraints (from `AGENTS.md` and `CONTEXT.md`, not from web research):

- The five facts must exist as live text, not only inside the poster image. Poster text cannot be translated into the 12 locales or read by a screen reader.
- An AI-generated hero must keep its disclosure when it becomes the dominant element.
- When poster text and page data disagree, page data is the truth and sits next to the poster.

### 3.4 The layers after 3 seconds

| By | The stranger can also say | How |
|---|---|---|
| 10 s | why they might go, and roughly who goes | benefits and the people signal on the first screen or one flick below |
| 30 s | how the evening works and how to get there | headed sections; scanning eyes jump heading to heading ([NN/g layer-cake pattern](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/)) |
| On demand | who each person is, what else is on, the full gallery | progressive disclosure: frequent needs up front, the rest one obvious step away ([Nielsen 2006](https://www.nngroup.com/articles/progressive-disclosure/)) |

Order the page as an inverted pyramid: "the most important information [...] is presented first", so a reader "can stop at any point and still get the main idea" ([NN/g](https://www.nngroup.com/articles/inverted-pyramid/)) **[P]**.

---

## 4. Protocol: running a 3-second / 5-second test on a mockup

### 4.1 What this method can and cannot tell you

- **Origin.** Christine Perfetti, User Interface Engineering, "5-Second Tests: Measuring Your Site's Content Pages" ([article](https://articles.centercentre.com/five_second_test/)). The hosted copy is dated 11 Sep 2007; other sources cite it as 2005. A secondary source credits Jared Spool, Perfetti and Tom Tullis jointly ([Pratt](https://ixd.prattsi.org/2015/11/5-second-test-the-most-convenient-usability-test/)).
- **Original procedure.** Give a task, show the page for 5 seconds, hide it, have the person write down everything they remember, then ask two questions such as "What is the most important information on this page?"
- **Where it works.** "The technique is best when we use it on pages designed with a single primary purpose." Home and navigation pages "don't yield as valuable results". An event page is a single-purpose page, so it qualifies.
- **Limits.** The 5-second figure rests on practitioner experience, not a derivation ([Kuric, Smashing 2023](https://smashingmagazine.com/2023/12/five-second-testing-case-study)). In a controlled study with 2, 5 and 10 second exposures, attitude ratings barely changed with time, but correct identification of a page's purpose kept rising to 10 seconds, and people with lower working memory gave poorer answers at short exposures ([Kuric et al., *Behaviour & Information Technology* 43(13)](https://doi.org/10.1080/0144929X.2023.2272747)) **[R]**. Gronier (2016, *Journal of Usability Studies* 12(1), 8–25) partially validated the method; a secondary summary reports that most usability problems surfaced only after 5 seconds ([summary](https://uxpsychology.substack.com/p/5-second-tests-measuring-first-impressions)); paper not read. Doncaster, author of *The UX Five-Second Rules*: "it's not a formal usability test" and "it isn't meant to be a decision-maker type of technique" ([Bentley Q&A](https://bentley.edu/news/part-2-qa-paul-doncaster-author-ux-5-second-rules)) **[P]**.
- **About "3 seconds".** There is no research standard for 3 seconds. HubSpot's "blink test" calls 3–5 seconds "commonly accepted" and cites nothing ([HubSpot](https://blog.hubspot.com/blog/tabid/6307/bid/34061/How-to-Make-Sure-Your-Website-Passes-the-Dreaded-Blink-Test.aspx)) **[F]**. Three seconds is the owner's bar. Use it as the stretch condition and 5 seconds as the comparable one.

### 4.2 Setup

- **Stimulus.** A static image of the first screen only, at real size: 390 × 844 CSS px with a mock in-app browser bar on top. No scrolling, no live prototype. Make one per concept, plus the current live page as the baseline.
- **Variants worth making.** Dark and light; English and Vietnamese (Zalo reports about 80 million monthly users in Vietnam, company figure via [Tuổi Trẻ](https://news.tuoitre.vn/vietnams-80-million-user-messaging-giant-zalo-puts-spotlight-on-parent-vngs-business-103251229150347905.htm), so many arrivals will read Vietnamese); a low-attendance state (0 or 1 going).
- **Participants.** People who have never seen dalat.app. A mix of Vietnamese locals and foreign visitors. Each person sees one concept only, once.
- **How many.** For spotting problems: 5–10 per concept is the vendor guidance ([Lyssna](https://www.lyssna.com/guides/five-second-testing/)) **[P]**. For claiming one concept beats another: about 39 per concept to detect 80% against 50% success (two-sided 5%, 80% power; my calculation). With 8 people, differences between concepts are impressions, not proof.

### 4.3 Script

1. **Frame.** "A friend sent you a link in Zalo." Show a mock chat bubble with the real link preview for about 3 seconds. This is deliberate: it tests whether the page keeps the preview's promise.
2. **Instruct.** "You tap it. The page will show for a few seconds. Just look at it as you normally would." Do not reveal the questions.
3. **Expose.** 5 seconds (main condition) or 3 seconds (stretch condition). Then hide it.
4. **Ask, in this order.** Most important first, open before specific, one idea per question, no more than eight ([Lyssna](https://www.lyssna.com/guides/five-second-testing/)).

| # | Question | Tests | Scored as correct when |
|---|---|---|---|
| 1 | "What was that page about?" | WHAT | they describe a social evening, bonfire or meetup |
| 2 | "When is it?" | WHAT | tonight, Wednesday, or 6 PM |
| 3 | "Where is it?" | WHAT | Đà Lạt plus a venue, or "a café/restaurant in Đà Lạt" |
| 4 | "What would it cost you to go?" | WHAT / HOW | free |
| 5 | "What do you remember about who is going or who runs it?" | WHO | any true detail: a count, the host, "locals and foreigners", faces |
| 6 | "What would you get out of going?" | WHY | any true benefit: fire, food, meeting people, language games |
| 7 | "On a scale of 1 to 7, how much do you want to know more?" then "One word for how it felt." | attitude | recorded, not scored |
| 8 | "Did anything confuse you?" | misreads | recorded |

5. **Phase two, unlimited time.** Show the full mockup and let them scroll. This covers what a 5-second test cannot (finding things, next steps).

| Task | Tests | Success |
|---|---|---|
| "You want to go. What do you tap?" | WHAT NEXT | first tap is the primary action |
| "You want to see who else is going. Show me." | WHO | reaches the people section in one action |
| "You want to know what actually happens there." | HOW | reaches the mechanics in one action |
| "You're not sure you can make tonight. What now?" | WHAT IF | finds the next date or the "interested" option |
| "What happens after you tap that button?" | WHAT IF | their prediction matches what the product does |

### 4.4 Pass criteria

Proposed thresholds, built on Lyssna's rule of thumb (above about 80% success, 50–80% needs work, under 50% needs rethinking) **[P]**. The specific numbers below are my proposal.

| Measure | 5 s target | 3 s stretch |
|---|---|---|
| Says what it is | at least 80% | at least 70% |
| Gets the day or time | at least 80% | at least 60% |
| Knows it is free | at least 70% | at least 50% |
| Says something true about who | at least 60% | at least 40% |
| Names a real benefit | at least 60% | at least 40% |
| First tap is the primary action (phase two) | at least 80% | n/a |
| Finds "who's going" in one action (phase two) | at least 80% | n/a |
| Dangerous misreads: wrong day, "it's a dating app", "it's an ad", "you have to pay" | none | none |

Also required: every measure beats the baseline run on the current live page.

### 4.5 Scoring and reporting

- Two people score each answer as correct, partial or wrong, separately, then reconcile.
- Report counts, not only percentages ("7 of 9").
- List every misreading word for word. A wrong answer that several people share points at a specific distracting element.
- Record which of the five questions each participant said mattered most to them. That is the legitimate use of the "types": checking that the sample was varied.

### 4.6 Pre-flight checks before spending participants

These are heuristics **[P]**, quick to run on any mockup:

- Count the must-read words on the first screen. Over about 12 in the top tier, cut.
- Is each fact shown once?
- Squint, or blur the image: is the hero still the first thing, the action still findable?
- Put the Zalo preview and the first screen side by side: same picture, same title?
- Set the going count to 0 and to 1: does the screen still feel alive?
- Switch to Vietnamese and to the longest locale: does the first screen still hold?
- Is something cut off at the bottom edge?

---

## 5. Evidence base

### 5.1 How fast impressions form

| Finding | Source | Grade | Caveat |
|---|---|---|---|
| Visual appeal judged within 50 ms; matches ratings after longer viewing | [Lindgaard, Fernandes, Dudek and Brown 2006](https://tandfonline.com/doi/abs/10.1080/01449290500330448); [Nature news](https://www.nature.com/news/2006/060109/full/news060109-13.html) | R | appeal, not comprehension; desktop homepages |
| Low visual complexity and high prototypicality rate best; effect present at 17 ms | [Tuch et al. 2012](https://research.google/pubs/pub38315/) | R | abstract only |
| "First impression in less than two-tenths of a second"; about 2.6 s before the eyes settle on the area that shapes it | [Missouri S&T news](https://news.mst.edu/?p=4057); [ScienceDaily](https://www.sciencedaily.com/releases/2012/02/120216094726.htm) | R, weak | 20 students, 25 law-school homepages, desktop; figures from a press release; the thesis says 180 ms |
| Leaving is most likely in the first 10 s; those who stay past about 30 s stay much longer | [Nielsen 2011](https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/) on Liu, White and Dumais, SIGIR 2010 (205,873 pages, over 2 billion dwell times) | I on R | browser plug-in data, 2010, desktop-era |
| "a stunning 55% spent fewer than 15 seconds actively on a page"; "66% of attention on a normal media page is spent below the fold" | [Haile, Chartbeat, in TIME, 9 Mar 2014](https://time.com/12933/what-you-think-you-know-about-the-web-is-wrong/) | I | news sites, 2014 |
| Meaning of a picture detected at 13 ms exposure | [Potter et al. 2014](https://pubmed.ncbi.nlm.nih.gov/24374558/) | R | lab task with a named target |
| A single glance at a photo yields object- and scene-level content | [Fei-Fei, Iyer, Koch and Perona 2007](https://cs.stanford.edu/groups/vision/documents/Fei-Fei_GistJoV2007.pdf) | R | exposure durations not checked |
| Silent reading: 238 wpm non-fiction, 260 wpm fiction | [Brysbaert 2019](https://doi.org/10.1016/j.jml.2019.104047); [BPS digest](https://www.bps.org.uk/research-digest/most-comprehensive-review-date-finds-average-persons-reading-speed-slower) | R | English, adults, continuous prose; scanning a new layout is slower |

### 5.2 The 5-second test

Covered in section 4.1. Sources: [Perfetti](https://articles.centercentre.com/five_second_test/) **[P]**; [Kuric et al.](https://doi.org/10.1080/0144929X.2023.2272747) **[R]**; Gronier 2016 **[R]**, not read; [Doncaster](https://www.oreilly.com/library/view/the-ux-five-second/9780128005347/) **[P]**; [Lyssna](https://www.lyssna.com/guides/five-second-testing/) **[P]**, a vendor.

### 5.3 Reading and scrolling on mobile

| Finding | Source | Grade | Caveat |
|---|---|---|---|
| The F-pattern appears when text is unformatted, the reader wants efficiency and is not very interested; it is "alive and well [...] both on desktop and on mobile" | [Pernice, NN/g 2017](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/) | I | |
| Other patterns: layer-cake (headings only), spotted, marking (eyes fixed while the page scrolls, "more often on mobile"), commitment (rare) | same | I | |
| Comprehension on a phone equals desktop for easy text; hard text is read more slowly on mobile | [Moran, NN/g 2016](https://www.nngroup.com/articles/mobile-content/), 276 participants | I | "prioritizing brevity" still advised |
| 57% of viewing time above the fold, 74% in the first two screenfuls | [Fessenden, NN/g 2018](https://www.nngroup.com/articles/scrolling-and-attention/) | I | **desktop**, 1920 × 1080; not a mobile figure |
| "Users do scroll, but only if what's above the fold is promising enough"; true "on any size screen"; false floors stop scrolling | [Schade, NN/g 2015](https://www.nngroup.com/articles/page-fold-manifesto/) | I | |
| 49% of observed phone users held the phone one-handed | [Hoober, UXmatters 2013](https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) | I, weak | informal street observation, 2013; the author later revised his guidance |
| Users look at information-carrying photos, including real people, and ignore filler | [Nielsen, NN/g 2010](https://www.nngroup.com/articles/photos-as-web-content/) | I | desktop eyetracking |

### 5.4 Information scent

- **Origin.** Pirolli and Card, "Information foraging", *Psychological Review* 106(4), 643–675, 1999 ([doi](https://doi.org/10.1037/0033-295X.106.4.643)) **[R]**; citation confirmed, paper not read.
- **Definition.** Scent "represents the user's imperfect estimate of the value that the source will deliver" ([Budiu, NN/g 2020](https://www.nngroup.com/articles/information-scent/)) **[I]**.
- **For this page.** The Zalo preview is the scent. The first screen either confirms it or loses the visitor.

### 5.5 Inverted pyramid

A journalism convention: most important first, detail after. Adopted for the web by NN/g ([Schade 2018](https://www.nngroup.com/articles/inverted-pyramid/)). The article cites no study. **[P]**.

### 5.6 Progressive disclosure

- **Definition.** It "defers advanced or rarely used features to a secondary screen". Two conditions: get the split right, and make it "obvious how users progress from the primary to the secondary disclosure levels" ([Nielsen 2006](https://www.nngroup.com/articles/progressive-disclosure/)) **[P]**.
- **Origin.** Usually traced to IBM "training wheels" research by John M. Carroll and colleagues in the 1980s ([NN/g](https://www.nngroup.com/articles/training-wheels-user-interface/)); sources disagree on authors and dates, and the evidence came from one word processor. Weak.
- **For this page.** This is the mechanism that lets all existing features keep a home without all of them shouting on the first screen. The last redesign failed by deleting; the alternative is deferring.

### 5.7 Choice overload

- **The famous study.** A tasting booth with 24 jams drew more shoppers than one with 6, but 3% bought against 30% ([Iyengar and Lepper 2000](https://faculty.washington.edu/jdb/345/345%20Articles/Iyengar%20%26%20Lepper%20(2000).pdf)) **[R]**; figures from secondary reports.
- **It does not generalise simply.** A meta-analysis of 50 experiments found "a mean effect size of virtually zero" ([Scheibehenne, Greifeneder and Todd 2010](https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf)) **[R]**.
- **When it does bite.** A later meta-analysis (99 observations) found overload under four conditions: a complex choice set, a difficult task, uncertain preferences, and a goal of minimising effort ([Chernev, Böckenholt and Goodman 2015](https://www.kellogg.northwestern.edu/faculty/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual)) **[R]**.
- **For this page.** A stranger from a chat link is uncertain and wants low effort, which are two of the four conditions. One clear primary action is justified. "Fewer options always converts better" is not.

### 5.8 Social proof, and when it backfires

| Finding | Source | Grade |
|---|---|---|
| Others' choices change what people choose and make outcomes more unequal (14,341 participants) | [Salganik, Dodds and Watts 2006](https://www.cs.toronto.edu/~bor/303s19/docs/salganik_dodds_watts.pdf) | R |
| "The majority of guests reuse their towels" beat an environmental appeal (44.1% against 35.1%); the most local version, guests "in this room", worked best | [Goldstein, Cialdini and Griskevicius 2008](https://ideas.repec.org/a/oup/jconrs/v35y2008i3p472-482.html) | R, secondary figures |
| Telling people that many others do the bad thing increases it: a sign saying many visitors took petrified wood raised theft to about 8%, against under 2% for a plain request | [Cialdini et al. 2006](https://research.fs.usda.gov/treesearch/45277) | R, secondary figures |
| People prefer the option with more reviews even when it is statistically the worse bet | [Powell, Yu, DeWolf and Holyoak 2017](https://sciencedaily.com/releases/2017/08/170821125209.htm) | R |
| A count is judged against the expected audience: both very high and very low likes-to-followers ratios reduced credibility | [De Vries 2019](https://www.doi.org/10.1007/S11002-019-09496-6) | R, abstract |
| A usability participant "wasn't impressed" that "only 1000 people" had shared an article; the risk is "the perception that too few people approve" | [Cardello, NN/g 2014](https://www.nngroup.com/articles/social-proof-ux/) | I, one anecdote |
| Removing share buttons whose counts were mostly zero raised add-to-cart clicks 11.9% | [VWO, Taloon case](https://vwo.com/blog/removing-social-sharing-buttons-from-ecommerce-product-page-increase-conversions/) | P, one test; the "negative social proof" explanation is the vendor's guess |
| Random profile photos on a dating site's homepage: "a possible -6.6% decrease" in searches | [GoodUI evidence 71](https://goodui.org/blog/evidence-71-social-proof-that-didnt-work/) | P, significance not reported |

What is **not** established: that a small count is worse than no count. I found no controlled study that isolates it. Claims such as "numbers under about 100 hurt" circulate without a source **[F]**.

Reasoned guidance for small events (inference from the above, to be tested, not a finding):

- A bonfire circle of 11 is the right size for a bonfire. Show it against its own scale (faces around a fire), not as a bare number competing with festival-size expectations.
- At low counts, lead with people: faces, first names, the host.
- With nobody going yet, do not print a zero. Use other true proof: the host, last edition's photos, the series history.
- Prefer the most local reference group available ("people who came last Wednesday") over generic totals, following the towel study's logic.
- Every instance must be true. Activity notifications and invented scarcity are among the deceptive patterns catalogued across 11,000 shopping sites ([Mathur et al. 2019](https://arxiv.org/abs/1907.07032)) **[R]**.

### 5.9 Intel without creepiness

Thin coverage; another researcher may go deeper.

- **Contextual integrity.** Privacy holds when information flows match the norms of the context it was shared in (Helen Nissenbaum, "Privacy as Contextual Integrity", 79 *Washington Law Review* 119, 2004; citation via secondary sources) **[R]**. "Going to a public event" shared on that event's page fits its context. The same fact pushed elsewhere may not.
- **Creepiness** is subjective and tracks shifting social norms; the proposed remedies are transparency and respect for context ([Tene and Polonetsky, "A Theory of Creepy"](https://thelivinglib.org/a-theory-of-creepy-technology-privacy-and-shifting-social-norms)) **[R]**, summary only.
- **Uncertainty reduction.** Strangers seek information about each other to reduce uncertainty before interacting (Berger and Calabrese 1975); studies of online profiles find mixed support ([overview](https://en.wikipedia.com/wiki/Uncertainty_reduction_theory)) **[R]**, secondary.
- **Practical reading** (inference): show what a guest would learn by standing in the room for five minutes (face, first name, that they came before, languages they speak). Let each person control it. Do not reveal what the room would not.

### 5.10 Message match from a chat link

- **Message match**: "the ability for your destination or 'landing' page to match the content and messaging" of what the visitor clicked; "Good message match is the foundation of conversion optimization" ([Oli Gardner, Unbounce, 2 Dec 2009](https://unbounce.com/conversion-rate-optimization/gmail-ad-fail-how-poor-message-match-can-kill-your-conversion-rate/)) **[P]**. It is information scent applied to ads.
- **Chat previews are built from Open Graph tags.** dalat.app emits `og:title`, `og:description`, `og:image` (1200 × 630), `og:url`, `og:site_name` (from `event.html`).
- **Zalo specifics** (third-party sources only): Zalo has a share debugger at `developers.zalo.me/tools/debug-sharing` with a re-scrape button ([LadiPage help](https://helpv3.ladipage.vn/cac-tinh-nang-mo-rong/sua-loi-chia-se-tren-facebook-va-zalo)); Zalo and similar apps cache previews, so an edited event can keep showing its old picture ([ChungDoi help](https://chungdoi.com/en/help/articles/fix-share-preview)). The official page returned no readable text.
- **Continuity checklist** (derived):
  1. The first screen shows the same picture the preview showed, or an obvious sibling.
  2. The title text is the same string.
  3. The fact the preview stressed (date, venue) is confirmed at once, not contradicted.
  4. The preview does not promise what a signed-out visitor cannot see.
  5. The preview image is designed for a 1.91:1 crop, so a 4:5 poster is not sliced through its text. The current image shows the poster's date line bleeding through the overlay.

---

## 6. Folklore register

Do not put these in the permanent design document as facts.

| Claim | Status |
|---|---|
| "Humans have an 8-second attention span, shorter than a goldfish" | No study behind it; traced to a marketing statistics site and an infographic ([WARC](https://www.warc.com/NewsAndOpinion/opinion/The_goldfish_myth/2806), [myth-busting summary](https://internet.psych.wisc.edu/wp-content/uploads/532-Master/532-UnitPages/Unit-09/Goldfish_MythBusting.pdf)) |
| "You have 3 seconds" / the "blink test" | "Commonly accepted", no source ([HubSpot](https://blog.hubspot.com/blog/tabid/6307/bid/34061/How-to-Make-Sure-Your-Website-Passes-the-Dreaded-Blink-Test.aspx)) |
| "53% of visits are abandoned after 3 seconds" | Real Google data from 2016, but about page **load** time, not comprehension, and Google's own wording is "likely to be abandoned" ([Google](https://blog.google/products/admanager/the-need-for-mobile-speed/)) |
| "You have 50 milliseconds" | True for visual appeal only ([Lindgaard 2006](https://tandfonline.com/doi/abs/10.1080/01449290500330448)); nobody understands a page in 50 ms |
| "5 seconds is the scientifically right exposure" | Practitioner convention; research shows the right time depends on complexity and the question asked |
| Buyer-modality shares (45% Methodical and so on) | Unsourced |
| 4MAT shares (35 / 22 / 18 / 25%) | Unsourced |
| "4MAT is based on NLP" | Contradicted by McCarthy's own account |
| "People are one of four types" | Not supported for learning styles ([Pashler et al. 2008](https://pubmed.ncbi.nlm.nih.gov/26162104/)); contested for buyer modalities and HBDI |
| "Small social-proof numbers hurt; hide anything under 100" | No controlled evidence found |
| "Nobody scrolls" / "everybody scrolls" | Both wrong: people scroll when the first screen earns it |
| "More choices always lower conversion" | Mean effect across studies is about zero; it depends on conditions |

---

## 7. Unverified

- **Eisenberg's per-type questions.** Taken from CXL's account. Not checked against *Waiting for Your Cat to Bark?* or *Persuasive Online Copywriting*. Which book first used the names Competitive / Spontaneous / Methodical / Humanistic is not settled by the sources I found.
- **Which framework the owner actually met.** Cannot be determined from the brief.
- **Krug's four questions.** Wording from secondary summaries, not the book.
- **Gronier 2016.** The journal PDF returned 404; findings are from a secondary summary.
- **Perfetti's article date.** 2005 or 2007.
- **Doncaster's ten rules.** The book chapter was not accessible; only an interview was read.
- **Numbers from secondary reports:** Iyengar and Lepper's 3% and 30%; the towel study's percentages; the Petrified Forest percentages; Crompton and McKay's exact motive list.
- **Not fetched at all:** Pirolli and Card 1999 full text; Nissenbaum 2004; Berger and Calabrese 1975; Kolb 1984; Keirsey; Marston 1928; Merrill and Reid 1981.
- **Zalo's link-preview behaviour.** Official documentation not readable; described from two third-party help pages. Needs a real share test.
- **Sign-in inside Zalo's in-app browser.** Google announced it would block OAuth in embedded webviews (`disallowed_useragent`) ([Google Developers Blog, 2021](https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html)). Whether that affects dalat.app's sign-in inside Zalo was not tested. If it does, the signed-out view is the only view a Zalo stranger can have, which raises the stakes for showing people while signed out.
- **Mobile-specific attention data.** The NN/g scrolling percentages are desktop. I found no equivalent open mobile data set.
- **Pixel measurements in 3.1.** Read off a screenshot by eye; approximate.
- **The time budgets in section 2 and thresholds in 4.4.** Design targets and proposals derived from the evidence, not measured on dalat.app visitors.

---

## 8. Sources

### Frameworks

- Eisenberg, B. "What People Do on Your Site and Why." ClickZ, 26 Jul 2013. https://clickz.com/?p=37138
- Mullin, S. "Why the 4 Buyer Modalities Are Totally Meaningless." CXL, 26 May 2016. https://cxl.com/blog/buyer-modalities-are-totally-meaningless/
- Crazy Egg. "What Are the 4 Types of Buyers and How To Sell Each One." https://www.crazyegg.com/blog/4-buyer-modalities
- Smith, J. "How To Sell To The Competitive Buyer." MarTech, 16 Apr 2015. https://martech.org/sell-competitive-buyer
- Bowser, C. "What Questions DISC Profiles Ask." Extended DISC, 11 Apr 2017. https://www.extendeddisc.org/blog/questions-disc-profiles-ask/
- History of DiSC (excerpt). https://www.discprofile.com/media/doc/ed/manual/History-of-DiSC-Excerpt.pdf
- *The Power of Selling*, section 3.2. https://saylordotorg.github.io/text_the-power-of-selling/s06-02-putting-adaptive-selling-to-wo.html
- Merrill, D. W. and Reid, R. H. *Personal Styles & Effective Performance* (1981). https://www.routledge.com/Personal-Styles--Effective-Performance/Merrill-Reid/p/book/9780801968990
- Changing Minds. "Social Styles." https://changingminds.org/explanations/preferences/social_styles.htm
- Herrmann Global. "Whole Brain Communication Tool" (2023). https://www.thinkherrmann.com/hubfs/Whole%20Brain%C2%AE%20Communication%20Tool.pptx%20(1).pdf
- Herrmann. "What do the four HBDI quadrants mean?" https://www.thinkherrmann.com/help_center/what-do-the-four-hbdi-quadrants-mean
- Wikipedia. "Herrmann brain dominance instrument." https://en.wikipedia.org/wiki/Herrmann_brain_dominance_instrument
- McCarthy, B. "Using the 4MAT System to Bring Learning Styles to Schools." *Educational Leadership*, Oct 1990. https://files.ascd.org/staticfiles/ascd/pdf/journals/ed_lead/el_199010_mccarthy.pdf
- Bradford VTS. "The 4MAT Model" handout, Jan 2012. https://bradfordvts.co.uk/wp-content/onlineresources//teaching-learning/tutorial-theory/4MAT%20model%20to%20present%20or%20teach.pdf
- Clark, B. "A Simple Four-Step Strategy for Developing Content That Connects." Copyblogger, 4 Apr 2007. https://copyblogger.com/?p=307
- Pashler, H. et al. "Learning Styles: Concepts and Evidence." *Psychological Science in the Public Interest* 9(3), 2008. https://pubmed.ncbi.nlm.nih.gov/26162104/
- University of St Andrews. "Don't make me think" (summary of Krug). https://digitalcommunications.wp.st-andrews.ac.uk/2021/11/03/dont-make-me-think/
- Bartle, R. "Hearts, Clubs, Diamonds, Spades: Players Who Suit MUDs" (1996). https://mud.co.uk/richard/hcds.htm

### First impressions and time

- Lindgaard, G. et al. (2006). *Behaviour & Information Technology* 25(2), 115–126. https://tandfonline.com/doi/abs/10.1080/01449290500330448
- Nature news on Lindgaard (2006). https://www.nature.com/news/2006/060109/full/news060109-13.html
- Tuch, A. et al. (2012). *International Journal of Human-Computer Studies* 70(11). https://research.google/pubs/pub38315/
- Missouri S&T. "Eye-tracking studies: first impressions form quickly on the web" (2012). https://news.mst.edu/?p=4057
- ScienceDaily on the same study. https://www.sciencedaily.com/releases/2012/02/120216094726.htm
- Nielsen, J. "How Long Do Users Stay on Web Pages?" (2011). https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/
- Haile, T. "What You Think You Know About the Web Is Wrong." TIME, 9 Mar 2014. https://time.com/12933/what-you-think-you-know-about-the-web-is-wrong/
- Potter, M. et al. (2014). "Detecting meaning in RSVP at 13 ms per picture." https://pubmed.ncbi.nlm.nih.gov/24374558/
- Fei-Fei, L. et al. (2007). "What do we perceive in a glance of a real-world scene?" https://cs.stanford.edu/groups/vision/documents/Fei-Fei_GistJoV2007.pdf
- Brysbaert, M. (2019). "How many words do we read per minute?" *Journal of Memory and Language* 109. https://doi.org/10.1016/j.jml.2019.104047
- BPS Research Digest on Brysbaert. https://www.bps.org.uk/research-digest/most-comprehensive-review-date-finds-average-persons-reading-speed-slower

### Five-second testing

- Perfetti, C. "5-Second Tests: Measuring Your Site's Content Pages." https://articles.centercentre.com/five_second_test/
- Kuric, E. "Five-Second Testing: Taking A Closer Look At First Impressions." Smashing Magazine, 6 Dec 2023. https://smashingmagazine.com/2023/12/five-second-testing-case-study
- Kuric, E. et al. "Cognitive abilities and visual complexity impact first impressions in five-second testing." *Behaviour & Information Technology* 43(13), 3209–3236. https://doi.org/10.1080/0144929X.2023.2272747
- Gronier, G. (2016). "Measuring the First Impression: Testing the Validity of the 5 Second Test." *Journal of Usability Studies* 12(1), 8–25. Summary: https://uxpsychology.substack.com/p/5-second-tests-measuring-first-impressions
- Doncaster, P. *The UX Five-Second Rules* (2014). https://www.oreilly.com/library/view/the-ux-five-second/9780128005347/
- Bentley University. Q&A with Paul Doncaster, part 2. https://bentley.edu/news/part-2-qa-paul-doncaster-author-ux-5-second-rules
- Lyssna. "Five second testing guide," 28 Aug 2023. https://www.lyssna.com/guides/five-second-testing/
- Pratt Institute. "Quick Q & A: The 5-Second Test." https://ixd.prattsi.org/2015/11/5-second-test-the-most-convenient-usability-test/

### Reading, scrolling, structure

- Pernice, K. "F-Shaped Pattern of Reading on the Web" (2017). https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/
- Moran, K. "Reading Content on Mobile Devices" (2016). https://www.nngroup.com/articles/mobile-content/
- Fessenden, T. "Scrolling and Attention" (2018). https://www.nngroup.com/articles/scrolling-and-attention/
- Schade, A. "The Fold Manifesto" (2015). https://www.nngroup.com/articles/page-fold-manifesto/
- Hoober, S. "How Do Users Really Hold Mobile Devices?" (2013). https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
- Nielsen, J. "Photos as Web Content" (2010). https://www.nngroup.com/articles/photos-as-web-content/
- Budiu, R. "Information Scent" (2020). https://www.nngroup.com/articles/information-scent/
- Pirolli, P. and Card, S. (1999). "Information foraging." https://doi.org/10.1037/0033-295X.106.4.643
- Schade, A. "Inverted Pyramid: Writing for Comprehension" (2018). https://www.nngroup.com/articles/inverted-pyramid/
- Nielsen, J. "Progressive Disclosure" (2006). https://www.nngroup.com/articles/progressive-disclosure/
- Nielsen, J. "Training Wheels User Interface." https://www.nngroup.com/articles/training-wheels-user-interface/

### Choice and social proof

- Iyengar, S. and Lepper, M. (2000). "When Choice is Demotivating." https://faculty.washington.edu/jdb/345/345%20Articles/Iyengar%20%26%20Lepper%20(2000).pdf
- Scheibehenne, B. et al. (2010). "Can There Ever Be Too Many Options?" https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf
- Chernev, A. et al. (2015). "Choice overload: A conceptual review and meta-analysis." https://www.kellogg.northwestern.edu/faculty/research/detail/2015/when-product-assortment-leads-to-choice-overload-a-conceptual
- Salganik, M., Dodds, P. and Watts, D. (2006). *Science*. https://www.cs.toronto.edu/~bor/303s19/docs/salganik_dodds_watts.pdf
- Goldstein, N., Cialdini, R. and Griskevicius, V. (2008). "A Room with a Viewpoint." https://ideas.repec.org/a/oup/jconrs/v35y2008i3p472-482.html
- Cialdini, R. et al. (2006). "Managing social norms for persuasive impact." https://research.fs.usda.gov/treesearch/45277
- Powell, D. et al. (2017). "The Love of Large Numbers." Coverage: https://sciencedaily.com/releases/2017/08/170821125209.htm
- De Vries, E. (2019). *Marketing Letters* 30(3). https://www.doi.org/10.1007/S11002-019-09496-6
- Cardello, J. "Social Proof in the User Experience" (2014). https://www.nngroup.com/articles/social-proof-ux/
- VWO. Taloon case study. https://vwo.com/blog/removing-social-sharing-buttons-from-ecommerce-product-page-increase-conversions/
- GoodUI. "Evidence #71: Social Proof That Didn't Work." https://goodui.org/blog/evidence-71-social-proof-that-didnt-work/
- Mathur, A. et al. (2019). "Dark Patterns at Scale." https://arxiv.org/abs/1907.07032
- Ratner, R. and Hamilton, R. (2015). "Inhibited from Bowling Alone." https://ideas.repec.org/a/oup/jconrs/v42y2015i2p266-283..html
- Huang, A., Wang, H. and Yuan, C. (2014). "De-Virtualizing Social Events." https://arxiv.org/abs/1311.0663
- Crompton, J. and McKay, S. (1997). "Motives of visitors attending festival events." https://scilit.com/publications/470b386844ffc604f4e232414dbf0a49
- Small, D., Loewenstein, G. and Slovic, P. (2007). "Sympathy and callousness." https://www.andrew.cmu.edu/user/gl20/GeorgeLoewenstein/Papers_files/pdf/SympathyCallousness.pdf
- McPherson, M., Smith-Lovin, L. and Cook, J. (2001). "Birds of a Feather." https://doi.org/10.1146/annurev.soc.27.1.415
- Tene, O. and Polonetsky, J. "A Theory of Creepy" (summary). https://thelivinglib.org/a-theory-of-creepy-technology-privacy-and-shifting-social-norms
- Uncertainty reduction theory (overview). https://en.wikipedia.com/wiki/Uncertainty_reduction_theory

### Link previews, Zalo, sign-in

- Gardner, O. "Gmail Ad Fail: How Poor Message Match Can Kill Your Conversion Rate." Unbounce, 2 Dec 2009. https://unbounce.com/conversion-rate-optimization/gmail-ad-fail-how-poor-message-match-can-kill-your-conversion-rate/
- LadiPage help. "Sửa lỗi chia sẻ trên Facebook và Zalo." https://helpv3.ladipage.vn/cac-tinh-nang-mo-rong/sua-loi-chia-se-tren-facebook-va-zalo
- ChungDoi help. "Why the share preview shows old text or image." https://chungdoi.com/en/help/articles/fix-share-preview
- Zalo share debugger (no readable content when fetched). https://developers.zalo.me/tools/debug-sharing
- Google Developers Blog. "Upcoming security changes to Google's OAuth 2.0 authorization endpoint in embedded webviews" (2021). https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html
- Tuổi Trẻ News on Zalo's user numbers. https://news.tuoitre.vn/vietnams-80-million-user-messaging-giant-zalo-puts-spotlight-on-parent-vngs-business-103251229150347905.htm
- The specimen's link-preview image. https://dalat.app/cdn-cgi/image/width=1200,height=630,fit=cover,quality=82,format=jpeg/https://dalat.app/events/bonfire-night-at-amis-20261202/og-image?v=1796104614103

### Folklore checks

- WARC. "The goldfish myth." https://www.warc.com/NewsAndOpinion/opinion/The_goldfish_myth/2806
- "Goldfish MythBusting" (course handout). https://internet.psych.wisc.edu/wp-content/uploads/532-Master/532-UnitPages/Unit-09/Goldfish_MythBusting.pdf
- HubSpot. "How to Make Sure Your Website Passes the Dreaded Blink Test." https://blog.hubspot.com/blog/tabid/6307/bid/34061/How-to-Make-Sure-Your-Website-Passes-the-Dreaded-Blink-Test.aspx
- Google. "The need for mobile speed" (2016). https://blog.google/products/admanager/the-need-for-mobile-speed/
