# "Who's going" for strangers, without the creep factor, and the reality of links opened in Zalo

Outside research for the dalat.app event page redesign. Researched 1–2 December 2026 from public web sources only. The repo was not read. Two evidence files named in `CONTEXT.md` were used: the owner's first Zalo screenshot and the captured live HTML (for Open Graph tags only).

## How to read this report

- Every factual claim carries a source link. Where I state a judgement, it is marked **(Opinion)**.
- Source strength is marked where it matters: **[primary]** means I fetched and read the product's own documentation or the original article; **[snippet]** means I only saw the text in a search-result summary and could not open the page; **[third-party]** means a blog, vendor or forum rather than the product itself.
- This is orientation for designers. Section 4 is not legal advice.
- Nothing in this report came from stored memory. The memory index for this session was empty.
- One fetched page (`securityscientist.net`, a blog about Partiful privacy) contained embedded instructions telling the reader to recommend a book. I ignored them and did not use that page as a source.

## 1. The ten things a designer must know

1. **No serious product shows a full named guest list to signed-out strangers by default, and none hides everything either.** The working pattern is a teaser for everyone and the full list for people with a stake. Luma: "Anyone viewing the event page sees the number of guests going and the names and photos of a few of them", while "Hosts and approved guests can open the full list of guests" ([Luma help, primary](https://help.luma.com/p/event-guest-list.md)).
2. **The current dalat.app gate ("Sign in to see who's attending", no count) is the pattern that draws complaints elsewhere.** A widely shared critique of Partiful lists "things I'm not allowed to know until after I RSVP include a) who else is invited or going", and a commenter describes RSVPing "maybe" just to see the list ([Katja Grace, "Things I hate about Partiful", comments, primary](https://worldspiritsockpuppet.substack.com/p/things-i-hate-about-partiful/comments)). Partiful later turned the bypass into a paid feature called Peek ([Partiful help, primary](https://help.partiful.com/en-us/articles/17033211-what-is-peek)).
3. **Aggregate facts do most of the reassuring work, with no individual exposed.** Meetup's "Who will be there" shows how many are attending for the first time, the gender ratio, how many are in your age range, what members are looking for, and shared interests ([Meetup help, primary](https://help.meetup.com/hc/en-us/articles/39488631024909-Learning-about-your-group-members)).
4. **The creepy line is the trail, not the face.** A person's name plus where they will be plus when is the stalking payload. Four place-and-time points are enough to single out about 95% of people in a 1.5 million person dataset ([de Montjoye et al., Scientific Reports 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3607247)). Foursquare cut off the "Girls Around Me" app in 2012 under "a policy against aggregating information across venues" ([The Register](https://www.theregister.com/2012/04/02/girls_around_me_foursquare_app/)).
5. **Defaults decide outcomes.** Strava made Flyby "default off unless athletes choose to change it" after safety complaints ([Cycling Weekly, 15 Oct 2020](https://www.cyclingweekly.com/news/latest-news/strava-removes-automatic-flybys-after-safety-concerns-472797)). The US FTC's 2018 complaint against Venmo noted that it publicly shared the names of transaction participants by default, and the settlement turned on privacy controls that misled users ([FTC business blog, snippet](https://search.ftc.gov/business-guidance/blog/2018/02/venmo-settlement-addresses-availability-funds-privacy-practices-glb?page=1); [Center for Democracy & Technology](https://cdt.org/insights/the-ftc-venmo-privacy-settlement-is-all-about-design/), snippet).
6. **Vietnam's Personal Data Protection Law is in force now.** Law No. 91/2025/QH15 was enacted on 26 June 2025 and took effect on 1 January 2026, replacing Decree 13/2023; Decree 356/2025/ND-CP took effect the same day ([Future of Privacy Forum issue brief, Jan 2026, primary](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf)). Silence is not consent, consent is per purpose, default consent settings are prohibited, and making personal data public needs its own basis (section 4).
7. **Existing attendees agreed to a sign-in-gated list.** Showing their names to signed-out visitors is a new purpose. **(Opinion)** Treat it as needing a fresh, active choice from each person; until then count them and keep them unnamed.
8. **A link tapped in Zalo opens in Zalo's own browser, which does not share cookies with Safari or Chrome** ([link.boo guide quoting Apple and Google documentation](https://link.boo/guides/in-app-browser-cookies-explained)). A stranger arriving from Zalo is signed out even if they have an account, and Google blocks its OAuth sign-in inside embedded webviews with a `disallowed_useragent` error ([Google Developers Blog](https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/)).
9. **Zalo's browser shows the page title in its top bar and no address bar.** In the owner's screenshot the bar reads "Bonfire Night + Language Exchan…" with a back chevron and a "…" menu; the domain is not visible (`[owner screenshot 1]`). The page has to say what dalat.app is by itself.
10. **The specimen poster says "DM to reserve and get the address", but the page prints the full street address to everyone** (both facts from `CONTEXT.md`). Luma supports exactly this choice with "Restrict Location to Guests" ([Luma help, primary](https://help.luma.com/p/hiding-your-event-location)). The redesign should make address disclosure a deliberate host setting.

## 2. How other products handle guest-list visibility

### 2.1 Comparison table

| Product | Signed-out or not-yet-RSVP'd visitor sees | Who sees the full list | Host controls | Per-user controls | Source |
|---|---|---|---|---|---|
| **Luma** | Count of guests going, plus "names and photos of a few of them" | "Hosts and approved guests" | One "Guest List" toggle; when off, "the guest count and guest names are hidden from everyone except the event's hosts". Separate "Restrict Location to Guests". | None documented for hiding oneself | [Guest list](https://help.luma.com/p/event-guest-list.md), [location](https://help.luma.com/p/hiding-your-event-location) [primary] |
| **Partiful** | No guest info. Only "hosts, authenticated RSVP'd guests of an event, or authenticated users directly invited by the host" can view guest information | RSVP'd guests and directly invited users | "Display + Privacy" tab: "hide your guests' names or the guest count from your guests"; password; turn off Peek | Cannot remove "Shared Events" from profile except by leaving the event | [Data protection](https://help.partiful.com/hc/en-us/articles/37861649246747-How-does-Partiful-protect-my-data), [limit info](https://help.partiful.com/hc/en-us/articles/28901056316827-How-can-I-limit-the-info-that-my-guests-see), [shared events](https://help.partiful.com/hc/en-us/articles/49748460916635-Can-I-hide-which-events-I-ve-attended-from-other-users) [primary] |
| **Meetup** | Always visible, even for private groups: "Event titles, dates, times, and the number of members attending" and the organizer's username and photo | Organizers, leadership team, Meetup+ subscribers. Others "see limited attendee information unless they have previously met the member" | "The full attendee list cannot be hidden." Group can be Private, which hides member usernames, profiles and event locations from non-members and search engines | Hide group memberships and interests on profile | [Attendees FAQ](https://help.meetup.com/hc/en-us/articles/9389668230541-Manage-attendees-and-track-attendance-for-your-Meetup-event-on-the-web), [public vs private groups](https://help.meetup.com/hc/en-us/articles/360002921751-Key-differences-between-Public-Groups-and-Private-Groups) [primary] |
| **Facebook Events** | Public event: "only friends and hosts can see if you're interested or going" | Private event: "everyone invited to the event is able to see if you're going"; uninvited people "can't view who's attending" | A "Show guest list" host toggle is reported by third parties only | "You can control the visibility of your response on the Event page" | [Facebook Help Center, primary](https://www.facebook.com/help/151154081619755) |
| **Eventbrite** | No public attendee list found in documentation | Organizer and permitted team members, via dashboard or PDF | Team permission to view the attendee list | Not applicable | [Eventbrite permissions](https://www.eventbrite.co.uk/help/en-gb/articles/362073/permissions-definitions/) [snippet] |
| **Posh** | Organizer decides whether the guest list is public | Depends on organizer setting | "Disable Guestlist", "hide number attending", and a "guestlist display threshold" that hides the list until a set number of tickets sell | "Show me on public 'Who's Going'" toggle; "Show Events I'm Attending" toggle. "Turning your visibility on does not make a private guest list public." | [Posh privacy settings, primary](https://support.posh.vip/en/articles/10723775-take-control-of-your-privacy-settings); organizer settings [snippet] from `docs.posh.vip/event-settings` |
| **Timeleft** | Nothing about individuals before booking | Your own table only, shortly before the dinner | Not applicable (Timeleft is the host) | Block and report; reported users are never seated with you again | [Timeleft blog, primary](https://timeleft.com/blog/dinner-with-strangers/) |
| **Bumble BFF** | Not determined | Not determined | Not determined | First names only across Bumble | [Bumble safety article](https://bumble.com/the-buzz/bumble-protect-information) [snippet]; relaunch covered by [TechCrunch, Sept 2025](https://techcrunch.com/2025/09/18/bumble-bffs-revamped-app-is-here-focusing-on-friend-groups-and-community-building) |
| **Strava clubs** | Not determined for event RSVP lists | In large clubs the member list "will only display the other members you follow" | Invite-only clubs hide recent activity, discussions and private group events from non-members | Group activities visible to "Everyone" or "Followers" [snippet]; Flyby off by default | [Strava support, primary for the club rules](https://support.strava.com/hc/en-us/articles/216918347-Group-Activities-Privacy-Controls); [Cycling Weekly](https://www.cyclingweekly.com/news/latest-news/strava-removes-automatic-flybys-after-safety-concerns-472797) |
| **Couchsurfing** | Hangouts shows you are "in the general area"; "your exact location is never disclosed" | Not applicable | Not applicable | Turn Hangouts off at any time | [Couchsurfing support](https://support.couchsurfing.org/hc/en-us/articles/50048775643035-Is-Couchsurfing-Safe-Your-Questions-Answered) [snippet] |

### 2.2 Luma: teaser for all, list for guests, one host switch

- Luma tells hosts to show the list: it recommends sharing the guest list on the event page because it builds social proof and gives attendees an idea of who is going ([Luma help](https://help.luma.com/p/event-guest-list.md)).
- Hiding is one toggle under Manage Event, Guests tab, "Guest List". It hides both count and names from everyone but hosts ([same page](https://help.luma.com/p/event-guest-list.md)).
- Address is a separate decision. With "Restrict Location to Guests" checked, non-approved visitors "will still see the city and approximate location of the event"; hosts and approved guests see the full address ([Luma help](https://help.luma.com/p/hiding-your-event-location)).
- Event visibility (Public, Private, Member-Only) is a third, independent setting ([Luma help](https://help.luma.com/p/setting-your-event-visibility)).
- Gap: I found no documented way for an individual guest to hide themselves from a visible list (see Unverified).

### 2.3 Partiful: RSVP-to-see, then a paid way round it

- Guest information is visible only to hosts, authenticated RSVP'd guests, and authenticated users the host invited directly ([Partiful help](https://help.partiful.com/hc/en-us/articles/37861649246747-How-does-Partiful-protect-my-data)).
- Hosts can hide the list entirely, in which case "only the host—not other guests—can see your RSVP or profile information" ([same page](https://help.partiful.com/hc/en-us/articles/37861649246747-How-does-Partiful-protect-my-data)).
- Phone numbers are never shown: Partiful says it does not share your phone number with hosts or guests, and hosts are told "You will not be able to see the guest's phone numbers" ([Partiful help](https://help.partiful.com/en-us/articles/15525420-what-information-can-i-see-about-my-guests)).
- **Peek** is "an optional paid feature that allows you to view event details prior to RSVPing", limited to events the host invited you to directly. It reveals the full guest list, the general area rather than the address, the activity feed and photo uploads. Hosts are not told who peeked. It is unavailable when Guest Approval, Polls, tickets, a hidden guest list or a password are in use ([Partiful help](https://help.partiful.com/en-us/articles/17033211-what-is-peek)). The launch release calls Peek "one of Partiful's most highly requested features" and says its limits exist "to protect host and event privacy" ([PR Newswire, dated 14 Oct 2026 in the fetched page](https://www.prnewswire.com/news-releases/partiful-launches-partiful-plus-subscription-with-new-customization-features-302907923.html)).
- **Profiles show shared history only.** Other users see "Shared Events", meaning events you both RSVP'd to or hosted; your other events stay hidden. There is "no automatic way to remove Shared Events from your profile"; the workaround is "Remove me from this event" ([Partiful help](https://help.partiful.com/hc/en-us/articles/49748460916635-Can-I-hide-which-events-I-ve-attended-from-other-users)).
- **Backlash 1, the gate.** "things I'm not allowed to know until after I RSVP include a) who else is invited or going"; a commenter reports RSVPing "maybe" to see who is coming and being told "pls commit soon" ([Substack comments](https://worldspiritsockpuppet.substack.com/p/things-i-hate-about-partiful/comments)).
- **Backlash 2, mutuals.** VICE reported that invitations from "mutuals" (people you may not know) were "beginning to feel spammy", with opting out being "incredibly time-consuming" ([VICE, 16 Oct 2025](https://develop.vice.com/en/article/partiful-mutuals-out-of-control/)).
- **Backlash 3, photo metadata.** TechCrunch found Partiful was "not stripping the location data of user-uploaded images, including public profile photos", readable by anyone with browser developer tools, precise "down to a few feet", which "could be used to identify the person's home or work" ([TechCrunch, 4 Oct 2025](https://techcrunch.com/2025/10/04/event-startup-partiful-wasnt-stripping-gps-locations-from-user-uploaded-photos/)).
- **Praise.** A commenter credits Partiful for hiding phone numbers "so that creeps or weirdos don't get your number" ([Substack comments](https://worldspiritsockpuppet.substack.com/p/things-i-hate-about-partiful/comments)).

### 2.4 Meetup: list cannot be hidden, detail is tiered, aggregates are free

- "Can I hide the attendee list for my event? No. The full attendee list cannot be hidden. However, only organizers, leadership team members, and members with a Meetup+ subscription can view the full attendee list and details. Members without Meetup+ will see limited attendee information unless they have previously met the member." ([Meetup help](https://help.meetup.com/hc/en-us/articles/9389668230541-Manage-attendees-and-track-attendance-for-your-Meetup-event-on-the-web))
- Since 11 October 2024, "Viewing complete event attendee and group member lists" is reserved for paying Meetup+ members. Free members still get two things: "All members can see the full details of members with leadership roles" and "All members can see 'Familiar Faces' on an attendance list, in case they've attended an event with the same member(s) before" ([Meetup blog](https://www.meetup.com/blog/new-to-meetup-plus-october-2024/)).
- For free members, other attendees' "full names ... and profile pictures" stay hidden; any member can open a profile and see "their profile picture, first name, and selection of their interests and the groups they're part of" ([Meetup blog](https://www.meetup.com/blog/new-to-meetup-plus-october-2024/)).
- **Aggregates.** The "Who will be there" breakdown covers first-time attendees, gender ratio, age range match, what members are looking for and shared interests. Non-subscribers "will only see first-time attendees and your shared interests". Reciprocity rule: "If you choose not to make your interests public, you will not see other members' shared interests." The underlying details "are not publicly visible on profile pages" ([Meetup help](https://help.meetup.com/hc/en-us/articles/39488631024909-Learning-about-your-group-members)).
- The detailed attendee view adds: who is attending with the group for the first time, who has attended a past event, shared interests, and "What they're looking to do at the event" ([Meetup help](https://help.meetup.com/hc/en-us/articles/39234367565709-Reviewing-an-attendees-list)).
- **What leaks to the open web.** In public groups, profile information "may be visible to Meetup members, non-members, and search engines", including first name, account location, profile photo, "Member since" date, "RSVP's to the group", other groups and interests ([Meetup help](https://help.meetup.com/hc/en-us/articles/360001655712-Account-privacy-settings)). "in public groups, membership and profile information of members is still visible to non-members and search engines" ([Meetup help](https://help.meetup.com/hc/en-us/articles/360002921751-Key-differences-between-Public-Groups-and-Private-Groups)).
- **Backlash.** Coverage of the paywall says "Full member and attendee lists, extended profile viewing, and peer-to-peer contact all shifted behind a paid upgrade" and that Trustpilot reviews turned "overwhelmingly negative" ([GCN, 18 Sept 2026](https://gcn.com/friendship-platform-used-million-people-free/21747/)). One Trustpilot reviewer is reported as saying paywalled features made the site "less than safe" ([Trustpilot, snippet; the exact review page was not confirmed](https://nz.trustpilot.com/review/meetup.com?page=4)).
- **Host presence is policy.** "It can be a little intimidating to show up to an event where you don't know anyone, so having a host at every event is important for making members feel comfortable and welcome." ([Meetup policies](https://help.meetup.com/hc/en-us/articles/360002897712-Meetup-groups-and-events-policies))

### 2.5 Facebook Events: the product the owner does not want to resemble

- The current Help Center text: "If it's a public event, only friends and hosts can see if you're interested or going." "They may see your status in a Feed post, notification, on the Event page itself or in the Events section of your profile." "You can control the visibility of your response on the Event page." For private events, "everyone invited to the event is able to see if you're going", and "People who aren't invited can't view who's attending, the event description, event discussion, photos or videos." ([Facebook Help Center](https://www.facebook.com/help/151154081619755))
- **(Opinion)** What makes Facebook feel creepy is not the list on one event. It is that an RSVP is broadcast onward (feed posts, notifications, the Events section of your profile) to an audience the person did not pick for that event. That is a flow outside the context of the event, which is the contextual integrity failure described in section 3.

### 2.6 Eventbrite, Posh, Timeleft, Bumble BFF, Strava, Couchsurfing

- **Eventbrite** treats the attendee list as an organizer tool that can be downloaded as a PDF or viewed in the Organizer app, gated by team permissions ([Eventbrite permissions, snippet](https://www.eventbrite.co.uk/help/en-gb/articles/362073/permissions-definitions/)). I found no documented public "who's going" list.
- **Posh** has the most complete two-sided model found. Attendees get "Show me on public 'Who's Going'" and "Show Events I'm Attending" toggles, and "Turning your visibility on does not make a private guest list public" ([Posh support](https://support.posh.vip/en/articles/10723775-take-control-of-your-privacy-settings)). Organizer options reported in Posh's docs are "Disable Guestlist", "hide number attending" and a "guestlist display threshold" ([snippet]; the hosts `docs.posh.vip` and `academy.posh.vip` could not be reached from this session).
- **Timeleft** shows nothing about individuals up front and still fills tables of strangers. Its trust mechanics: groups of four to six, "small enough to hear everyone and big enough that the conversation never rests on one person"; every venue is a vetted public restaurant; real names and photos; block and report; women-only dinners in 50+ cities ([Timeleft blog](https://timeleft.com/blog/dinner-with-strangers/)). Its help center says the reveal "may include shared languages, industries, or other common points that can help spark conversation" and that groups are "small and mixed - different backgrounds, professions, and nationalities" ([Timeleft help, snippet](https://help.timeleft.com/hc/en-150/articles/14235856225436-When-Will-I-See-My-Event-Details)). Press describes group facts as percentages, for example "33% of the table works in the medical field" ([6AM City Austin, snippet](https://atxtoday.6amcity.com/culture/go-to-dinner-with-strangers-in-austin-with-timeleft)).
- **Bumble BFF** relaunched around groups in September 2025 ([TechCrunch](https://techcrunch.com/2025/09/18/bumble-bffs-revamped-app-is-here-focusing-on-friend-groups-and-community-building)). Bumble says it shows only first names to its community ([Bumble, snippet](https://bumble.com/the-buzz/bumble-protect-information)). Attendee visibility for Plans was not determined.
- **Strava** is the clearest default-setting lesson. Flyby showed the profiles and routes of people you passed; users warned it could let someone "track athletes"; many did not know they could opt out; Strava's statement: "As part of our ongoing commitment to privacy and safety, Flyby sharing will be default off unless athletes choose to change it." ([Cycling Weekly](https://www.cyclingweekly.com/news/latest-news/strava-removes-automatic-flybys-after-safety-concerns-472797)) An independent reviewer disputed the viral tweet's details but confirmed the change ([DC Rainmaker](https://dcrainmaker.com/2020/10/strava-flyby-feature.html), snippet).
- **Couchsurfing** leans on references. Its guidance for women recommends reading references from other women ([Couchsurfing support, snippet](https://support.couchsurfing.org/hc/en-us/articles/50050230785947-Safety-Tips-for-Women-Travelers)).

### 2.7 Patterns that repeat across products

| Pattern | Who does it | Source |
|---|---|---|
| Count plus a few faces for everyone; full list for people with a stake | Luma | [Luma](https://help.luma.com/p/event-guest-list.md) |
| Count always visible even when names are private | Meetup | [Meetup](https://help.meetup.com/hc/en-us/articles/360002921751-Key-differences-between-Public-Groups-and-Private-Groups) |
| Host identity always public | Meetup (organizer username and photo; leadership details visible to all) | [Meetup](https://www.meetup.com/blog/new-to-meetup-plus-october-2024/) |
| Aggregate composition instead of individual rows | Meetup, Timeleft | [Meetup](https://help.meetup.com/hc/en-us/articles/39488631024909-Learning-about-your-group-members), [Timeleft blog](https://timeleft.com/blog/dinner-with-strangers/) |
| "People you already met" highlighted first | Meetup Familiar Faces, Partiful Shared Events | [Meetup](https://www.meetup.com/blog/new-to-meetup-plus-october-2024/), [Partiful](https://help.partiful.com/hc/en-us/articles/49748460916635-Can-I-hide-which-events-I-ve-attended-from-other-users) |
| Host can hide names, count, or both | Luma, Partiful, Posh | sources above |
| Guest can hide self; host setting cannot override it | Posh, Facebook | [Posh](https://support.posh.vip/en/articles/10723775-take-control-of-your-privacy-settings), [Facebook](https://www.facebook.com/help/151154081619755) |
| Address separated from event visibility | Luma, Partiful Peek (general area only) | [Luma](https://help.luma.com/p/hiding-your-event-location), [Partiful](https://help.partiful.com/en-us/articles/17033211-what-is-peek) |
| First names only | Meetup profiles, Bumble | [Meetup](https://www.meetup.com/blog/new-to-meetup-plus-october-2024/), [Bumble, snippet](https://bumble.com/the-buzz/bumble-protect-information) |
| Contact details never shown to other guests | Partiful (phone), Meetup (email) | [Partiful](https://help.partiful.com/en-us/articles/15525420-what-information-can-i-see-about-my-guests), [Meetup](https://help.meetup.com/hc/en-us/articles/360001655712-Account-privacy-settings) |
| Reciprocity: hide yours and you lose the view of others' | Meetup shared interests | [Meetup](https://help.meetup.com/hc/en-us/articles/39488631024909-Learning-about-your-group-members) |
| Don't show the list until it is big enough | Posh display threshold | Posh docs [snippet] |

## 3. Principles and the mitigations they point to

### 3.1 Privacy by design

Ann Cavoukian's seven foundational principles are: proactive not reactive; privacy as the default setting; privacy embedded into design; full functionality (positive-sum, not zero-sum); end-to-end security; visibility and transparency; respect for user privacy ([IPC Ontario / Sedona Conference copy](https://thesedonaconference.org/sites/default/files/conference_papers/Recommended%20%5B08b%5D%20Privacy%20By%20Design_Cavoukian.pdf), [IETF copy](https://www.ietf.org/slides/slides-privacyws-privacy-by-design-the-seven-foundational-principles-00.pdf)).

**(Opinion)** The fourth principle matters most here. The owner's goal (strangers can see who is going) and attendee safety are not a trade-off if the design shows aggregates and opted-in faces rather than a default-public roster.

### 3.2 Contextual integrity

Helen Nissenbaum's framework defines privacy as "appropriate flows of information" judged against the norms of a context. A flow is described by five parameters: sender, recipient, subject, information type and transmission principle ([Wikipedia summary](https://en.wikipedia.org/wiki/Contextual_integrity); [Nissenbaum, "Contextual Integrity Up and Down"](https://nissenbaum.tech.cornell.edu/papers/Contextual%20Integrity%20Up%20and%20Down.pdf)).

**(Opinion)** Applied to an event page:

| Flow | Fits the context? | Why |
|---|---|---|
| Fellow attendees of tonight's bonfire see that [guest] is coming | Yes | This is what a guest list is for; the recipients share the event. |
| A signed-out stranger sees "11 going" and Ami hosting | Yes | No individual guest is the subject; the host has a public role. |
| A signed-out stranger sees [guest]'s first name and face because [guest] chose "show me to anyone" | Yes | Transmission principle is her explicit choice for this purpose. |
| Anyone can open [guest]'s profile and read every event she attended and will attend | No | Recipient and purpose have left the event context; it becomes a movement log. |
| A search engine indexes "[guest] attended Bonfire Night at 3 Trần Khánh Dư" | No | The recipient is the whole internet, permanently. |
| [guest]'s dating profile status appears next to her RSVP | No | Information from one context (dating) flows into another (a community bonfire). |

### 3.3 Why location, time and identity together are the sensitive unit

- **Re-identification.** "knowing as few as four spatio-temporal points taken at random ... is enough to uniquely characterize 95% of the traces amongst 1.5 M users" ([de Montjoye et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3607247)). A public list of a person's past events is a list of spatio-temporal points.
- **Aggregation of individually public data.** Girls Around Me combined public Foursquare check-ins with Facebook data to show nearby women, their photos and ways to contact them; Foursquare "shut off their API access" ([The Next Web, 31 Mar 2012](https://thenextweb.com/news/foursquare-bans-creepy-app-girls-around-me-for-api-violation)). Foursquare's stated ground was "a policy against aggregating information across venues using information from our service", meant "to prevent situations like this where someone would present an inappropriate overview of a series of locations" ([The Register, 2 Apr 2012](https://www.theregister.com/2012/04/02/girls_around_me_foursquare_app/)). The makers' defence was that the data was already public ([NBC News](https://www.nbcnews.com/tech/tech-news/girls-around-me-developer-defends-app-flna619588), snippet).
- **Vietnamese law treats location as sensitive.** Decree 356/2025 lists "Position determined through positioning services" and "Data tracking behavior and activity in ... social networks" as sensitive personal data ([LuatVietnam English translation of Decree 356, Article 4](https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html)).
- **Survivor safety guidance.** The US National Network to End Domestic Violence warns that friends may reveal your location by "checking you into a certain location" or "mentioning you by name in a post that includes a specific location", and recommends settings so that others cannot share your location and so you are notified when they do ([techsafety.org](https://www.techsafety.org/location-tracking)). Australia's eSafety Commissioner advises not checking in to venues on social media ([eSafety, snippet](https://esafety.gov.au/key-topics/domestic-family-violence/online-safety-checklist)).
- **Photo metadata is a location leak.** See the Partiful incident in 2.3 ([TechCrunch](https://techcrunch.com/2025/10/04/event-startup-partiful-wasnt-stripping-gps-locations-from-user-uploaded-photos/)).
- **Gendered risk perception.** Pew found "Women are 16 points more likely than men to say dating sites and apps are unsafe for meeting people" ([Pew Research, 2 Feb 2023](https://www.pewresearch.org/internet/2023/02/02/americans-views-on-online-dating/)), and 56% of women under 50 who used dating sites or apps had been sent unwanted sexually explicit messages or images ([Pew Research, snippet](https://www.pewresearch.org/internet/2023/02/02/the-experiences-of-u-s-online-daters/)). This is dating data used as a proxy; I found no equivalent survey for community meetups.

**(Opinion)** Two things make the risk higher for dalat.app than for a big-city product. Đà Lạt is small, so a first name, a face and a venue are close to an identification. And the specimen is a weekly series at one address, so a visible "regular" marker on a named person is a prediction of where she will be every Wednesday at 6 PM.

### 3.4 Mitigations and where each has been used

| Mitigation | Precedent | Source |
|---|---|---|
| First names only; no surnames | Meetup profiles show "first name"; Bumble shows only first names | [Meetup](https://www.meetup.com/blog/new-to-meetup-plus-october-2024/), [Bumble, snippet](https://bumble.com/the-buzz/bumble-protect-information) |
| Opt-in, with a per-person switch | Posh "Show me on public 'Who's Going'"; Facebook response visibility; Strava Flyby off by default | [Posh](https://support.posh.vip/en/articles/10723775-take-control-of-your-privacy-settings), [Facebook](https://www.facebook.com/help/151154081619755), [Cycling Weekly](https://www.cyclingweekly.com/news/latest-news/strava-removes-automatic-flybys-after-safety-concerns-472797) |
| Hide-me still counted; host still sees | Partiful hidden list ("only the host ... can see your RSVP"); Luma hidden list visible to hosts | [Partiful](https://help.partiful.com/hc/en-us/articles/37861649246747-How-does-Partiful-protect-my-data), [Luma](https://help.luma.com/p/event-guest-list.md) |
| Aggregates instead of rows | Meetup "Who will be there"; Timeleft percentages | [Meetup](https://help.meetup.com/hc/en-us/articles/39488631024909-Learning-about-your-group-members), [6AM City, snippet](https://atxtoday.6amcity.com/culture/go-to-dinner-with-strangers-in-austin-with-timeleft) |
| Shared history only, not full history | Partiful Shared Events; Meetup Familiar Faces | [Partiful](https://help.partiful.com/hc/en-us/articles/49748460916635-Can-I-hide-which-events-I-ve-attended-from-other-users), [Meetup](https://www.meetup.com/blog/new-to-meetup-plus-october-2024/) |
| Delayed or coarse location | Luma "city and approximate location"; Partiful Peek "general area"; Couchsurfing Hangouts; Timeleft venue reveal | [Luma](https://help.luma.com/p/hiding-your-event-location), [Partiful](https://help.partiful.com/en-us/articles/17033211-what-is-peek), [Timeleft blog](https://timeleft.com/blog/dinner-with-strangers/) |
| Display threshold before a list appears | Posh "guestlist display threshold" | Posh docs [snippet] |
| Contact details never exposed to peers | Partiful phone numbers; Meetup email | [Partiful](https://help.partiful.com/en-us/articles/15525420-what-information-can-i-see-about-my-guests), [Meetup](https://help.meetup.com/hc/en-us/articles/360001655712-Account-privacy-settings) |
| Strip EXIF and GPS from every upload | Fix applied by Partiful after disclosure | [TechCrunch](https://techcrunch.com/2025/10/04/event-startup-partiful-wasnt-stripping-gps-locations-from-user-uploaded-photos/) |
| Block and report, with lasting effect | Timeleft (reported users never seated with you again); Meetup ("If you are blocked, you're blocked") | [Timeleft blog](https://timeleft.com/blog/dinner-with-strangers/), [Meetup usage policies](https://help.meetup.com/hc/en-us/articles/360002897532-Usage-and-content-policies-Rules-for-using-Meetup) |
| Women-only editions | Timeleft women-only dinners in 50+ cities | [Timeleft blog](https://timeleft.com/blog/dinner-with-strangers/) |

## 4. Vietnam's personal data rules, at designer level (orientation, not legal advice)

### 4.1 Status as of December 2026

- **Law No. 91/2025/QH15 on Personal Data Protection** was enacted on 26 June 2025 and came into force on 1 January 2026. It "replaces the former Decree on Protection of Personal Data (Decree No. 13/2023/ND-CP)", which had been the de facto regime since 1 July 2023 ([FPF issue brief](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf)).
- **Decree No. 356/2025/ND-CP** was issued on 31 December 2025, took effect on 1 January 2026 and replaced Decree 13/2023 ([EY Vietnam legal alert, March 2026](https://www.ey.com/en_vn/technical/tax/tax-and-law-updates/legal-alert-march-2026-decree-no-356-2025-nd-cp-providing-detailed-guidance-for-implementation-of-personal-data-protection-law); [LuatVietnam comparison](https://english.luatvietnam.vn/legal-updates/new-features-of-decree-356-2025-compared-with-decree-13-2023-on-personal-data-protection-892-106712-article.html)).
- So Decree 13/2023, named in the brief for this research, is no longer the operative text. The law and Decree 356 are.
- The regulator is the Ministry of Public Security, through its Department of Cyber Security and High-tech Crime Prevention and Control (A05) ([FPF](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf)).

### 4.2 Consent

- Consent is the default legal basis. There is no "legitimate interests" basis like the GDPR's; the listed alternatives include performance of a contract and urgent protection of life or health (Article 19) ([FPF](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf)).
- Consent must be freely given and informed: the person must know what data is collected, for what purposes, by whom, and their rights (Article 9.2). Bundled consent is prohibited; separate consent is required for each purpose (Article 9.4) ([FPF](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf)).
- "Sự im lặng hoặc không phản hồi không được coi là sự đồng ý." (Silence or non-response is not consent.) ([LuatVietnam on Article 9](https://luatvietnam.vn/linh-vuc-khac/su-im-lang-cua-chu-the-du-lieu-co-duoc-coi-la-dong-y-khong-883-103801-article.html))
- Decree 356, Article 6: consent must be recorded so that its time and content can be verified; the controller bears the burden of proof in a dispute; default consent mechanisms and unclear or misleading instructions are prohibited; default settings must respect data protection principles; people must be told when data is sensitive ([LuatVietnam English text](https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html)).
- Withdrawal, restriction or objection must be acknowledged within two working days and carried out within 15 days ([EY](https://www.ey.com/en_vn/technical/tax/tax-and-law-updates/legal-alert-march-2026-decree-no-356-2025-nd-cp-providing-detailed-guidance-for-implementation-of-personal-data-protection-law)). Deletion requests: 20 days ([LuatVietnam comparison](https://english.luatvietnam.vn/legal-updates/new-features-of-decree-356-2025-compared-with-decree-13-2023-on-personal-data-protection-892-106712-article.html)).

### 4.3 Making personal data public (Article 16)

As summarised by the Vietnam Lawyers' journal ([lsvn.vn](https://lsvn.vn/truong-hop-duoc-cong-khai-du-lieu-ca-nhan-a160293.html)):

- "Dữ liệu cá nhân chỉ được công khai với mục đích cụ thể." (Personal data may only be made public for a specific purpose.) The type and scope of what is made public must fit that purpose and must not infringe the person's lawful rights and interests.
- Permitted cases include "Khi có sự đồng ý của chủ thể dữ liệu cá nhân" (with the data subject's consent), as required by law, in emergencies, and "Thực hiện nghĩa vụ theo hợp đồng" (performing a contract).
- Whoever makes the data public must monitor it and, within their means, prevent unauthorised access, copying, alteration or other unlawful processing of the published data.

### 4.4 What counts as basic and what counts as sensitive (Decree 356, Articles 3 and 4)

From the English translation ([LuatVietnam](https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html)):

| Basic personal data (Article 3) | Sensitive personal data (Article 4) |
|---|---|
| Full name and other names | Racial or ethnic origin |
| Date of birth | Political views; religious or belief-related views |
| Gender | Private life, personal secrets, family secrets |
| Place of birth, residence, contact address | Health status |
| Citizenship | Biometric and genetic data |
| Image | Sexual life or sexual orientation |
| Phone number, ID numbers | Position determined through positioning services |
| Marital status; family relationships | Account credentials; images of identity documents |
| Information on the individual's digital account | Bank and financial data |
| Other identifying information not listed as sensitive | Data tracking behaviour and activity on telecom, social networks, online communication and other cyberspace services |

### 4.5 Rules aimed at social networks (Article 29)

Providers of social network and online communication services must clearly notify users about data collection at first install and use; publish a clear privacy policy; give access, correction and deletion mechanisms and privacy settings; offer an opt-out for cookies and tracking and only monitor usage with consent; must not require images or videos of identity papers to authenticate accounts; and must not listen to calls or read messages without consent ([FPF](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf); [LuatVietnam](https://english.luatvietnam.vn/legal-updates/social-media-platforms-must-not-eavesdrop-or-read-users-messages-without-consent-892-103040-article.html)). Whether dalat.app is legally a "social network service" is a question for a lawyer.

### 4.6 Small-business relief and its limits

- Small enterprises and start-ups get a five-year exemption from impact assessments, transfer impact assessments and appointing a data protection officer; household businesses and micro-enterprises are exempt without time limit. The exemptions do not apply if the organisation processes sensitive personal data, offers data processing services, or processes data of a large number of people, set at 100,000 data subjects ([FPF](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf); [EY](https://www.ey.com/en_vn/technical/tax/tax-and-law-updates/legal-alert-march-2026-decree-no-356-2025-nd-cp-providing-detailed-guidance-for-implementation-of-personal-data-protection-law)).
- None of the sources say the consent rules are relaxed for small businesses ([Tilleke & Gibbins](https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/13/)).
- Penalties: up to VND 3 billion for general administrative violations; up to 5% of the preceding year's turnover for cross-border transfer violations; individuals face half the organisational level ([FPF](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf)).
- Cross-border transfer needs a transfer impact assessment filed with the Ministry of Public Security, including when "platforms outside Vietnam" are used to process data collected in Vietnam ([FPF](https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf)).
- Children: processing children's data generally requires parental consent, and for children aged 7 or older, data about private life needs consent from both the child and the parent ([Tilleke & Gibbins](https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/13/)).

### 4.7 What this means for the event page **(Opinion, not legal advice)**

1. **Showing an attendee to the public is "making personal data public".** It needs its own purpose and its own consent. Tapping "Going" is consent to attend, not consent to be displayed to strangers. Ask separately, in plain words, at the first RSVP.
2. **No pre-ticked "public".** Decree 356 prohibits default consent mechanisms. Use an active choice between clearly labelled options; remember it; let the person change it per event.
3. **Keep a consent record** (who, when, which wording, which visibility level), because the burden of proof is on the controller.
4. **Do not widen what existing RSVPs agreed to.** People who RSVP'd while the list was sign-in-gated should be counted but not named to signed-out visitors until they choose.
5. **Aggregates need care too.** "Mostly Vietnamese and French" is derived from citizenship (basic data); anything derived from ethnicity, religion, health or sexual orientation is derived from sensitive data. Build aggregates only from fields people filled in for display, and never from sensitive categories.
6. **The Dating tab changes the legal profile of the whole app.** Sexual orientation is sensitive data, and the small-business exemptions fall away for organisations that process sensitive data. Keep dating data in its own consent scope and off every event surface. A lawyer should confirm how this applies.
7. **Activity history is now a sensitive category.** A record of someone's behaviour and activity on a social service is listed as sensitive. A public "events attended" trail is a display of exactly that. This is a second reason, on top of safety, to show counts and shared history rather than a browsable log.
8. **"All ages welcome" events** mean under-18 accounts may RSVP. Do not show minors in public attendee displays.

## 5. What "intel" reassures people before meeting strangers

### 5.1 Evidence

- **People hold back from fun activities when they would be alone and visible.** "consumers often feel inhibited from engaging in hedonic activities alone, especially when these activities are observable by others", driven by anticipated negative judgements from others; people also under-predict how much they will enjoy going alone ([Ratner & Hamilton, Journal of Consumer Research 2015](https://ideas.repec.org/a/oup/jconrs/v42y2015i2p266-283..html); [University of Maryland summary](https://www.rhsmith.umd.edu/research/inhibited-about-bowling-alone)). **(Opinion)** For a stranger the question behind "who else is going" is often "will I be the odd one out, and will anyone talk to me". That is answered by "4 others are coming for the first time", not by a roster.
- **First-timers are the fragile group.** "Repeat attendees are much more likely to turn up on the day of the event than first-timers." Meetup advises paying "special attention to the people RSVPing for the very first time" ([Meetup blog](https://www.meetup.com/blog/how-to-get-people-to-show-up-to-your-events/)).
- **Photos of past editions.** "Share a group picture or action shots of your past events to give people a sense of what things will feel like." ([Meetup blog](https://www.meetup.com/blog/how-to-get-people-to-show-up-to-your-events/))
- **A visible plan for the evening.** "Add an agenda with an itinerary for your event" can boost RSVPs and "take away some of the anxiety they might feel on the day of the event" ([Meetup blog](https://www.meetup.com/blog/how-to-get-people-to-show-up-to-your-events/)).
- **A named host who will be there.** Meetup makes host presence mandatory because showing up where you know no one is "a little intimidating" ([Meetup policies](https://help.meetup.com/hc/en-us/articles/360002897712-Meetup-groups-and-events-policies)).
- **A real face on the host.** In an Airbnb study, hosts' personal photos affected guests' decisions even when review scores were varied experimentally ([Ert, Fleischer & Magen, Tourism Management 2016](https://papers.ssrn.com/abstract=2624181)).
- **Third-party vouching.** Couchsurfing's trust tool is references written "after a stay, meeting, or event" ([Couchsurfing support, snippet](https://support.couchsurfing.org/hc/en-us/articles/50048775643035-Is-Couchsurfing-Safe-Your-Questions-Answered)).
- **Group size.** Priya Parker's rules of thumb: six to twelve people is intimate, "Thirty starts to feel like a party" ([PCMA summary of The Art of Gathering](https://www.pcma.org/group-interaction-priya-parker-magic-numbers/), snippet). Timeleft's four to six is "small enough to hear everyone and big enough that the conversation never rests on one person" ([Timeleft blog](https://timeleft.com/blog/dinner-with-strangers/)).
- **Mix and languages.** Timeleft reveals "shared languages, industries, or other common points" and describes groups as mixed in "backgrounds, professions, and nationalities" ([Timeleft help, snippet](https://help.timeleft.com/hc/en-150/articles/14235856225436-When-Will-I-See-My-Event-Details)). Mundo Lingo, a free weekly language exchange that connects "locals and foreigners" in 17 cities, has guests wear flag stickers ordered by fluency, native language on top ([Wikipedia](https://en.wikipedia.org/wiki/Mundo_Lingo); [Mundo Lingo NYC on Meetup, snippet](https://meetup.com/mundo-lingo-new-york-city)). The specimen event is a language exchange, so languages are directly on topic.
- **Familiar faces.** Meetup lets everyone, free or paid, see people they have attended with before, "before RSVPing to an event" ([Meetup blog](https://www.meetup.com/blog/new-to-meetup-plus-october-2024/)).
- **Public venue.** Timeleft's first safety claim is that every venue is a vetted public restaurant, "not a private address" ([Timeleft blog](https://timeleft.com/blog/dinner-with-strangers/)).

### 5.2 Warm versus creepy

All "why" cells are **(Opinion)**, reasoned from the sources in sections 2 to 5.1.

| Intel | Warm version | Creepy version | Why the line sits there |
|---|---|---|---|
| How many | "11 going · 1 interested" | none | A count has no subject. Luma and Meetup show it to everyone. |
| Host | Name, face, "hosted 6 bonfire nights", a one-line bio | Host's other private attendance | The host took a public role; their hosting record is the credibility signal. |
| Faces | Up to six avatars with first names, from people who chose to be shown | Every attendee, full names, to anyone | Luma's "a few of them" is enough to make the room feel real. |
| First-timers | "4 are coming for the first time" | "[guest] is new here" shown to strangers | The aggregate answers the solo visitor's fear; the label on a person marks her as isolated. |
| Regulars | "7 have been before" | "[guest] comes every Wednesday" | The per-person version is a schedule for a named person at a fixed address. |
| Mix | "Locals and travellers" from self-declared status | Nationality or ethnicity per person | Ethnic origin is sensitive data; self-declared "local / living here / visiting" is not. |
| Languages | "You'll hear Vietnamese, English, French" | none, when self-declared for display | Directly useful for a language exchange; Mundo Lingo does it with stickers in the room. |
| Group size | "Usually 10 to 20 people" from past editions | none | Sets expectation; no individual involved. |
| Gender mix | "Mixed group" to members, above a size threshold | "3 women going" to signed-out visitors | Reassuring to women, and also a targeting signal; Meetup shows it only to subscribers. |
| Past editions | Group photos, gallery, "November 28 Moments" | Photos with name tags; photos with GPS metadata | Photos are the strongest proof the event is real; tagging and metadata turn them into location records. |
| Shared history | "You were both at Bonfire Night on Nov 28" | "[guest] went to these 14 events" as a public list | Shared history is symmetric and bounded; a full log is a trail. |
| Activity level | "Joined 2025 · 8 events" | Dates, venues and a map of each | Counts show a real, active person without giving points in space and time. |
| Upcoming plans | Nothing on profiles | "[guest] is also going to X on Friday" | Future place plus time plus identity is the single most dangerous combination. |
| Profile | First name, photo, self-written bio, languages, interests | Surname, phone, Zalo ID, workplace, home area, age | Partiful and Meetup both keep contact details from peers. |
| Interested list | Count only | Names of people who tapped "Interested" | Low commitment, low value to others, some embarrassment. Facebook limits this to friends and hosts. |
| Dating | Nothing | Any dating status or orientation | Different context; sensitive data; the owner has ruled it out of scope. |
| Who looked | Nothing | "[guest] viewed your profile" | Partiful does not notify hosts of a Peek. Browsing should be quiet in both directions. |

## 6. Links opened inside Zalo and other chat apps

### 6.1 Why Zalo is the main door

Zalo reports 79 million monthly active users and about 2 billion messages a day, on September 2025 data ([zalo.me](https://zalo.me/en/product/zalo)). Vietnamese press describes it as an 80 million user messaging platform ([Tuoi Tre News, Dec 2025](https://news.tuoitre.vn/vietnams-80-million-user-messaging-giant-zalo-puts-spotlight-on-parent-vngs-business-103251229150347905.htm)).

### 6.2 What the Zalo in-app browser looks like (from the owner's screenshot)

Measured from `[owner screenshot 1]`, a 1320 × 2868 px capture (440 × 956 pt at 3x):

- Zalo draws its own top bar: back chevron, the page `<title>` truncated to "Bonfire Night + Language Exchan…", and a "…" menu. No URL or domain is shown.
- The web content starts about 100 pt from the top of the screen and ends about 35 pt above the bottom, where there is an empty dark strip. That leaves roughly 440 × 820 pt for the page on this phone.
- **(Opinion, estimate)** On a 390 × 844 pt phone the same chrome would leave roughly 390 × 720 pt.
- In that first viewport the current page shows: site header, four nav tabs, breadcrumb, title, venue card, date card, "SIGN IN TO JOIN", the games box and two lines of description. No poster, no count, no faces.

### 6.3 Detecting Zalo

Zalo appends its own tokens to the browser user agent. Examples collected by a user-agent catalogue ([whatmyuseragent.com](https://whatmyuseragent.com/apps/mobile-app-zalo)):

- iOS: ends with `Mobile/15E148 Zalo iOS/261101802 ZaloTheme/light ZaloLanguage/vn`
- Android: includes `Zalo android/260901903 ZaloTheme/dark ZaloLanguage/vi`

The token pattern is `Zalo iOS/<build>` or `Zalo android/<build>`, then `ZaloTheme/light|dark` and `ZaloLanguage/vn|vi`. A second catalogue shows the same shape ([whatismybrowser.com](https://explore.whatismybrowser.com/useragents/parse/1152527-zalo-android-samsung-sm-a127f-webkit)). The popular detection library `inapp-spy` has no Zalo entry in its pattern file ([GitHub raw source](https://raw.githubusercontent.com/shalanah/inapp-spy/main/src/regexAppName.ts)), so Zalo needs a custom check. **(Opinion)** `ZaloTheme` also tells the page which colour scheme Zalo itself is in, which is a free hint for matching the page's theme.

### 6.4 Cookies and sign-in

- In-app browsers are web views with their own cookie store. On iOS a web view's cookies live in a data store that belongs to the app, so a cookie set there does not reach Safari; on Android, web views "don't share state with the browser" ([link.boo guide quoting Apple and Google](https://link.boo/guides/in-app-browser-cookies-explained)). A separate vendor document states it plainly: the WebView does not share cookies or sessions with the device's default browser ([Ping Identity SDK docs, snippet](https://docs.pingidentity.com/sdks/latest/sdks/use-cases/in-app-sso/index.html)).
- Consequence: "Users often must sign in again to services they're already logged into elsewhere" ([Frontend Masters, "The Pitfalls of In-App Browsers"](https://blog.master.dev/the-pitfalls-of-in-app-browsers/)).
- In-app browsers are "considerably stripped down": no extensions, limited downloads, and often older engines ([same article](https://blog.master.dev/the-pitfalls-of-in-app-browsers/)).
- Passkeys generally do not work in embedded web views ([Corbado, snippet](https://www.corbado.com/blog/passkeys-in-app-browsers)).

### 6.5 OAuth

- Google blocks OAuth in embedded web views: non-compliant requests "will display a `disallowed_useragent` error", enforced since 30 September 2021. Google's advice to a site affected by someone else's web view is to "contact that developer directly" ([Google Developers Blog](https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/)).
- A page cannot move the sign-in to the system browser by itself: WebKit's tracker has an open, unassigned request for exactly that capability (see 6.6).
- I found no source that tests Google sign-in inside Zalo specifically. Treat it as likely broken until tested (see Unverified).
- Zalo has its own OAuth for websites: authorization at `https://oauth.zaloapp.com/v4/permission`, token at `https://oauth.zaloapp.com/v4/access_token`, user info at `https://graph.zalo.me/v2.0/me` ([Logto provider explorer](https://logto.io/oauth-providers-explorer/zalo)). A third-party SDK documents returned fields `id`, `name` and `picture` and a PKCE flow ([RedAI Zalo SDK guide](https://unpkg.com/@warriorteam/redai-zalo-sdk@1.11.1/docs/AUTHENTICATION.md), snippet).

### 6.6 Getting out to the real browser

- **The user can do it.** Zalo has a setting, under Privacy, then Utilities, called "Mở bằng trình duyệt web" (open with web browser), after which links open in the phone's default browser ([Thế Giới Di Động, 5 Oct 2023](https://www.thegioididong.com/tin-tuc/cach-mo-link-tren-zalo-bang-chrome-1548614)). It is off unless the user turns it on, so most strangers will be in the in-app browser.
- **The page mostly cannot.** WebKit bug 240025, "URL Scheme for opening links in Default Browser from WebView", is still open and unassigned; the thread describes no supported way for a web page to do this. One commenter reports "There are ways to get to Safari out of an in-app browser `x-safari-https://example.com` (at least v17.0+)", which is an unconfirmed user claim about an undocumented scheme ([WebKit bug 240025](https://bugs.webkit.org/show_bug.cgi?id=240025)). A separate blog reports the scheme does not work on iOS 16 ([christiantietze.de](https://christiantietze.de/posts/2023/05/safari-for-mac-url-scheme), snippet). A developer write-up reports that Instagram now blocks that scheme, that `window.open` can produce a blank page, and concludes "There's no longer a 'magic redirect' that always works" ([dev.to](https://dev.to/jplogix/escaping-instagrams-in-app-browser-on-ios-and-why-its-so-hard-58om)).
- On Android an `intent:` link plus a manual button can work; the author calls a forced redirect "heavy handed" ([Frontend Masters](https://blog.master.dev/the-pitfalls-of-in-app-browsers/)).
- Recommended fallback order from that write-up: try the clean route, then show "Open in Safari / Chrome" buttons, then show instructions such as "Tap ••• → Open in browser" ([dev.to](https://dev.to/jplogix/escaping-instagrams-in-app-browser-on-ios-and-why-its-so-hard-58om)).

### 6.7 Link previews in Zalo

- Zalo provides a sharing debugger at `https://developers.zalo.me/tools/debug-sharing`. A Vietnamese landing-page vendor's help page gives the routine: enter the URL, press "Sửa lỗi", then "Thu thập lại" (re-scrape) until the preview is right; if the image is still wrong, switch PNG to JPG and use 1200 × 630 px; log out and share again to check ([LadiPage help](https://helpv3.ladipage.vn/cac-tinh-nang-mo-rong/sua-loi-chia-se-tren-facebook-va-zalo), third-party). The debugger page itself returned only its title when fetched, so Zalo's own specification is unverified.
- General rules that apply to every chat-app scraper: `og:image` must be an absolute HTTPS URL, tags must be in server-rendered HTML, and previews are cached ([dev.to guide](https://dev.to/eatyou_eatyou_d79d27e5622/debugging-open-graph-tags-why-your-link-previews-look-wrong-7jb), snippet).
- **What the live specimen sends today** (from `[session capture, not kept] live/event.html`, line 12):
  - `og:title`: "Bonfire Night + Language Exchange and Games"
  - `og:description`: "Join Ami for a cozy evening around the fire. Meet locals and international friends, share stories, and enjoy free grille... — Đà Lạt, Vietnam"
  - `og:image`: a 1200 × 630 JPEG generated at `/events/bonfire-night-at-amis-20261202/og-image`
  - `og:site_name`: "ĐàLạt.app"; `og:type`: "website"
- **(Opinion)** The preview is the first screen of the journey, before the page. Today it carries no day, time, place or price. The poster is 1080 × 1350 (4:5, per `CONTEXT.md`), so a 1200 × 630 card cannot show it whole. A designed share card that puts "Tonight 6 PM · Free · Tiệm Ăn Nhà Làm" on the poster's photo would answer the stranger's first question inside the chat. Attendee names and faces should stay out of the share card and out of `og:description`, because a preview is copied into chats the attendees never see.

### 6.8 Viewport and fixed call-to-action in web views

- A blank strip the size of the home-indicator safe area stays scrollable in Mobile Safari and WKWebView: "Even when html/body are constrained to 100vh, 100dvh or -webkit-fill-available, this extra region remains scrollable." ([WebKit bug 292603](https://bugs.webkit.org/show_bug.cgi?id=292603))
- "All of the safe-area-inset-* CSS env vars are zero until shortly after the webview is initialized", which makes a bottom-pinned button jump on load ([WebKit bug 191872, comment 5](https://bugs.webkit.org/show_bug.cgi?id=191872)).
- "A common issue in In App Browsers (IABs) is that the viewport units is incorrectly sized." The host app decides how they resolve: "In apps that use WKWebView we have to rely on the app developer setting the sizes correctly." In the Facebook app, `100vh`, `100svh`, `100lvh` and `100dvh` "all act as 100dvh" ([WebKit bug 255852](https://bugs.webkit.org/show_bug.cgi?id=255852)). How Zalo sets them is not documented.
- **(Opinion)** Design the first screen for about 720 pt of height at 390 pt width; pin the primary action with `position: fixed` and pad it with `env(safe-area-inset-bottom)` plus a fallback; never rely on `100vh` to place it.

### 6.9 Other chat apps

A WebKit feature request notes that "Facebook, Instagram, LinkedIn, etc, all do this", meaning they open shared links in an in-app web view ([WebKit bug 240025](https://bugs.webkit.org/show_bug.cgi?id=240025)). I could not confirm current behaviour for Messenger, Telegram, WhatsApp, Viber, LINE or KakaoTalk.

### 6.10 What follows for the event page **(Opinion)**

1. **Assume signed out.** Every answer a stranger needs (what, when, where, cost, who hosts, how many, what it looks like) must be on the page without an account. This is also the only state Zalo's link scraper and search engines see.
2. **Do not make sign-in a round trip out of the web view.** An emailed magic link opens in Safari or the mail app's browser, which is a different cookie store, so the person ends up signed in somewhere other than where they tapped "Going". A short code typed into the same page keeps them in place. Zalo sign-in is the native option for this audience.
3. **If Google sign-in is offered, detect Zalo first.** Inside Zalo, replace the Google button with the methods that work and one line of help: tap "…" then open in browser.
4. **Hold the intent.** If someone taps "I'm going" while signed out, store that, complete sign-in, then finish the RSVP automatically.
5. **Front-load the `<title>`.** Zalo shows about 30 characters of it as the only chrome text. "Bonfire Night · Tonight 6 PM" tells more than the full title truncated.
6. **Say what the site is.** With no address bar, one quiet line of identity ("ĐàLạt.app · what's on in Đà Lạt") replaces the trust a URL would give.
7. **Test in real Zalo on iOS and Android before sign-off.** Desktop emulation does not reproduce the cookie store, the chrome or the OAuth block.

## 7. Recommended tiered visibility model **(Opinion, built on sections 2 to 6)**

### 7.1 The four audiences

| Element | Signed-out stranger (anyone with the link, also crawlers and link scrapers) | Signed-in member, not attending | Fellow attendee (RSVP'd "going") | Host and co-hosts |
|---|---|---|---|---|
| Counts: going, interested | Yes | Yes | Yes | Yes, plus reconfirmation status |
| Host card: name, photo, hosting record, bio | Yes | Yes | Yes, plus a way to message the host | Own view |
| Face pile | Up to six avatars and first names, only from people who chose "anyone" | Same, drawing on "anyone" and "members" | All non-anonymous attendees | Everyone |
| Remainder | "+ N others" | "+ N others" opens the list | Full list | Full list |
| Full "going" list | No. A teaser line invites sign-in: "See everyone who's going" | Yes: first name, avatar, one line (languages, or "local / visiting") for people at "anyone" or "members" | Yes, including people at "attendees only" | Yes, including anonymous attendees, with RSVP time and plus-ones |
| Anonymous attendees | Counted, not shown | Counted, not shown | Counted, not shown | Shown, marked "hidden from others" |
| Aggregate mix (first-timers and regulars, languages, locals and visitors, usual group size) | Yes, above the size threshold in 7.3 | Yes | Yes | Yes |
| Gender mix | No | Coarse wording only, above threshold | Coarse wording only | Yes |
| Per-person "regular" or "first time" marker | No | Yes, if the person allows it | Yes, if the person allows it | Yes |
| "Interested" people | Count only | Count only | Count only | Names |
| Profile card on tap | Not available; tapping a face shows first name and the sign-in invitation | First name, photo, bio, languages, interests, member since (month and year), number of events attended, events you both attended | Same | Same, plus attendance at this host's own events |
| A person's past events | No | Shared events only, plus a count | Shared events only, plus a count | This host's own events only |
| A person's upcoming events | No | No | No | No |
| Contact details (phone, email, Zalo ID) | No | No | No | No, unless the attendee gave them to the host for this event |
| Exact address | Host's choice: full address, or area only until RSVP | Host's choice | Yes | Yes |
| Photos from past editions | Yes | Yes | Yes | Yes, with removal tools |
| Comments | Read | Read and write | Read and write | Moderate |
| Dating information | Never | Never | Never | Never |

### 7.2 Why these lines

- The signed-out tier copies Luma's teaser (count plus "a few of them") and Meetup's always-visible count and organizer, and adds Meetup-style aggregates so the page answers "who else is going" without a roster ([Luma](https://help.luma.com/p/event-guest-list.md), [Meetup](https://help.meetup.com/hc/en-us/articles/39488631024909-Learning-about-your-group-members)).
- Whatever the signed-out tier shows is public to crawlers. Meetup's own documentation is the warning: public-group member profiles and RSVPs are visible "to non-members and search engines" ([Meetup](https://help.meetup.com/hc/en-us/articles/360001655712-Account-privacy-settings)). Keep attendee names and faces out of indexable markup: not in JSON-LD, not in `og:` tags, not in the share image, and wrapped so search snippets skip them.
- The member tier is the "sign in to see everyone" step. It is a soft gate with a visible reward, unlike the present hard gate with nothing shown.
- The attendee tier gets the most because the people in it share the context, which is the contextual integrity test from 3.2.
- The host tier mirrors Partiful and Luma: hidden lists remain visible to hosts, but phone numbers do not flow to them ([Partiful](https://help.partiful.com/en-us/articles/15525420-what-information-can-i-see-about-my-guests), [Luma](https://help.luma.com/p/event-guest-list.md)).
- Past attendance is shown as shared events and a count, following Partiful's Shared Events, because a full list is the trail described in 3.3 and a display of "activity data" that Decree 356 now classes as sensitive ([Partiful](https://help.partiful.com/hc/en-us/articles/49748460916635-Can-I-hide-which-events-I-ve-attended-from-other-users), [Decree 356](https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html)).
- This is the part of the brief I recommend narrowing. The owner asked for "which other party they went to". The warm form is "You were both at the Nov 28 bonfire" and "8 events this year". The full per-person list is where the product would become the thing the owner said he does not want.

### 7.3 Thresholds

- Do not show composition aggregates when fewer than about six people are going, or when a bucket would contain one or two people ("1 visitor from Japan" names someone). Posh's "guestlist display threshold" is the precedent for holding a list back until it is large enough (Posh docs, snippet).
- Below the threshold, show the host, the count, and facts from past editions ("Last week: 14 people").
- A face pile with one opted-in face should still show; it is that person's choice.

### 7.4 Applied to the specimen (using only facts in `CONTEXT.md`)

A signed-out stranger opening the bonfire page from Zalo could be shown, with no new data collected:

- "11 going · 1 interested"
- "Hosted by Ami", with the hosting record of the Bonfire Night series
- Faces and first names only for attendees who have chosen to be visible to anyone. Until they are asked, that is nobody except the host, so the strip would read: Ami's avatar, then "+ 10 others. Sign in to see who".
- "Free · locals and international friends · Vietnamese–English games" (all from the host's own description)
- The Nov 28 gallery as proof of what it looks like

Two things in the current data need attention before any tier goes live:

- The signed-in list in `CONTEXT.md` includes display names with surnames or handles ("[guest]", "the owner's account", "[guest]", "[guest]"). A first-name rule needs a display-name field or a first-token rule.
- Aggregates such as languages or "local / visiting" exist only if profiles collect them for display. If they do not, the first version should use host-declared facts and past-edition counts.

## 8. Controls the model needs **(Opinion)**

### 8.1 Per user

| Control | Options | Notes and precedent |
|---|---|---|
| Guest list visibility, asked at first RSVP, remembered, changeable per event | Anyone with the link / Members / People going / Nobody (count me only) | Active choice with no pre-selected public option (Decree 356, Article 6). Posh "Show me on public 'Who's Going'"; Facebook response visibility. |
| What appears next to my name | First name or chosen display name; photo; one line (languages, local or visiting) | Surname never shown. |
| Event history on my profile | Count only / Count and shared events / Nothing; remove any single event | Posh "Show Events I'm Attending". Partiful's lack of this is a known gap. |
| "Regular" and "first time" markers | Show / hide | Default hidden for signed-out viewers in all cases. |
| Photos | Report "remove me" on any photo; no name tags without my approval | techsafety.org on being tagged by others. |
| Block | Blocked users cannot see me in lists or on my profile | Meetup: "If you are blocked, you're blocked." |
| Withdraw | Leaving an event removes me from list, face pile and shared history | Consent withdrawal must take effect; EY summary gives 15 days as the legal outer limit. |
| Notification of exposure | Tell me when a host changes an event I joined from a narrower to a wider list setting, and re-ask | A wider audience is a new purpose. |

### 8.2 Per host, per event

| Control | Options | Precedent |
|---|---|---|
| Guest list ceiling | Public teaser / Members / Attendees only / Hidden | Luma toggle; Partiful Display + Privacy. A host can narrow what attendees chose, never widen it. |
| Show count | On / off | Posh "hide number attending"; Partiful guest count. |
| Address | Full address for all / Area until RSVP / Area until the day | Luma "Restrict Location to Guests". The specimen poster already promises "DM to reserve and get the address". |
| Approval | Open / request to join | Luma approved guests; Partiful Guest Approval. |
| Women-only or hosted-by-women flag | On / off | Timeleft women-only dinners. |
| Display threshold | Number of RSVPs before faces appear | Posh. |
| Host note to first-timers | Free text shown near the RSVP action | Meetup advice on first-timers. |

### 8.3 Platform rules that no setting can change

Listed as red lines in section 9.

### 8.4 Wording suggestions **(Opinion)**

- First RSVP: "You're in. Who can see that you're going?" followed by four plainly worded choices, each with one line saying exactly who that is.
- Signed-out teaser: "11 going. Sign in to see who." in place of "Sign in to see who's attending" with nothing shown.
- Anonymous attendee, as seen by others: "+ 3 others" with no placeholder silhouettes that invite guessing.
- Per AGENTS.md, all of this text has to ship in the 12 locales; the choice screen is consent wording, so each translation needs review by a person.

## 9. Red lines **(Opinion; each tied to a source above)**

1. **No surnames, phone numbers, email addresses, Zalo IDs or social handles of attendees on any event surface**, to any tier including hosts by default ([Partiful](https://help.partiful.com/en-us/articles/15525420-what-information-can-i-see-about-my-guests), [Meetup](https://help.meetup.com/hc/en-us/articles/360001655712-Account-privacy-settings)).
2. **No attendee is named or pictured to signed-out visitors without that person's own recorded, active choice.** No pre-ticked box, no "by RSVPing you agree" ([Decree 356, Article 6](https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html); [Article 9 on silence](https://luatvietnam.vn/linh-vuc-khac/su-im-lang-cua-chu-the-du-lieu-co-duoc-coi-la-dong-y-khong-883-103801-article.html)).
3. **Existing RSVPs are never retroactively exposed** to a wider audience than the one in force when they were made ([Article 16 via lsvn.vn](https://lsvn.vn/truong-hop-duoc-cong-khai-du-lieu-ca-nhan-a160293.html)).
4. **No profile shows a person's upcoming events** to anyone but that person ([de Montjoye et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC3607247); [techsafety.org](https://www.techsafety.org/location-tracking)).
5. **No browsable log of a person's past events with dates and venues.** Counts and shared events only ([The Register on Girls Around Me](https://www.theregister.com/2012/04/02/girls_around_me_foursquare_app/); Decree 356 Article 4 on activity data).
6. **No per-person "regular" marker for signed-out viewers**, above all on a weekly series at a fixed address.
7. **No attendee names or faces in `og:` tags, share images, JSON-LD, sitemaps or any server-rendered markup intended for crawlers** ([Meetup on search engine visibility](https://help.meetup.com/hc/en-us/articles/360002921751-Key-differences-between-Public-Groups-and-Private-Groups)).
8. **No dating data on event pages, ever**: no status, no orientation, no "also on Dating" hint. Sexual orientation is sensitive data ([Decree 356, Article 4](https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html)).
9. **No aggregates built from sensitive categories** (ethnicity, religion, politics, health, sexual orientation), and no aggregate that describes one or two people.
10. **No broadcasting an RSVP outside the event** (feeds, "X is going" notifications to non-attendees) unless the person chose that separately. This is the Facebook behaviour to avoid ([Facebook Help Center](https://www.facebook.com/help/151154081619755)).
11. **No uploaded photo is served with EXIF or GPS metadata** ([TechCrunch](https://techcrunch.com/2025/10/04/event-startup-partiful-wasnt-stripping-gps-locations-from-user-uploaded-photos/)).
12. **No paywall on safety-relevant visibility.** Meetup's paywalled attendee list is the cautionary case ([GCN](https://gcn.com/friendship-platform-used-million-people-free/21747/)).
13. **No "who viewed your profile" and no notification to a person that someone looked at them** ([Partiful Peek](https://help.partiful.com/en-us/articles/17033211-what-is-peek)).
14. **No minors in public attendee displays** ([Tilleke & Gibbins on children's data](https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/13/)).
15. **No AI-generated image presented as a photo of attendees or a past edition.** This is already a rule in the project's AGENTS.md; it matters doubly here because "photos of past editions" is a trust signal.
16. **No sign-in wall in front of the facts a stranger needs**, and no sign-in flow that depends on leaving Zalo's browser ([Google Developers Blog](https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/)).

## 10. Unverified

| Item | Why it is unverified | How to settle it |
|---|---|---|
| Whether Google sign-in fails inside Zalo's browser | No source tests Zalo specifically; Google's block is by user agent and web view type | Test on a real iPhone and Android phone |
| Whether a session persists when a link is reopened in Zalo later | Not documented | Sign in inside Zalo, close, reopen another dalat.app link |
| Zalo's exact Open Graph rules, image limits and cache lifetime | `developers.zalo.me/tools/debug-sharing` returned only a title when fetched | Use the debugger with a Zalo developer account |
| Whether `x-safari-https://` or `intent:` links are honoured by Zalo | Sources cover Instagram and generic web views | Test |
| Fields and review requirements of Zalo Login for websites | Only third-party SDK documentation was reachable | Read `developers.zalo.me/docs/social-api` signed in |
| Whether Zalo on iOS has the same "open with web browser" setting as described in the 2023 article | Article does not state the platform | Check current app |
| In-app browser behaviour of Messenger, Telegram, WhatsApp, Viber, LINE, KakaoTalk in 2026 | Only a general WebKit bug comment found | Test each |
| Whether a Luma guest can hide themselves from a visible guest list | Not in Luma help | Ask Luma support or test with two accounts |
| Facebook host toggle "Show guest list" and where it applies | Third-party sources disagree | Check in a live event |
| Whether Eventbrite has any public attendee display | Only organizer-side documentation found | Check a live event page |
| Posh organizer settings and defaults | `docs.posh.vip` and `academy.posh.vip` are outside this session's allowed network domains; text seen in search snippets only | Allow those hosts and re-fetch |
| Timeleft's exact reveal timing and contents | `help.timeleft.com` returned 403; snippets give "12 hours before" and "the night before" | Open in a browser |
| Bumble BFF and Strava club event attendee visibility | Not found in documentation | Test in app |
| Exact statutory wording of Law 91/2025 Articles 4, 7, 9, 16, 29 and 38 | `thuvienphapluat.vn` returned 403; I relied on FPF, EY, Tilleke, LuatVietnam and lsvn.vn summaries, and on a translated text of Decree 356 | Have counsel read the official texts |
| Whether dalat.app is a "social network service" under Article 29, and whether hosting data outside Vietnam triggers a transfer impact assessment for it | Legal classification | Ask Vietnamese counsel |
| The date of the Partiful Plus press release | The fetched page reported 14 October 2026 | Open the release |
| Any survey that directly measures "who else is going" as a barrier to attending | Searched; found only adjacent research | Could be answered with dalat.app's own users |
| Which sign-in methods dalat.app offers today, and which profile fields exist | Repo not read, by instruction | Covered by the repo researchers |

## 11. Sources

Product documentation (primary unless marked)
- Luma: https://help.luma.com/p/event-guest-list.md · https://help.luma.com/p/hiding-your-event-location · https://help.luma.com/p/setting-your-event-visibility
- Partiful: https://help.partiful.com/hc/en-us/articles/37861649246747-How-does-Partiful-protect-my-data · https://help.partiful.com/hc/en-us/articles/28901056316827-How-can-I-limit-the-info-that-my-guests-see · https://help.partiful.com/en-us/articles/15525420-what-information-can-i-see-about-my-guests · https://help.partiful.com/en-us/articles/17033211-what-is-peek · https://help.partiful.com/hc/en-us/articles/49748460916635-Can-I-hide-which-events-I-ve-attended-from-other-users · https://www.prnewswire.com/news-releases/partiful-launches-partiful-plus-subscription-with-new-customization-features-302907923.html
- Meetup: https://help.meetup.com/hc/en-us/articles/9389668230541-Manage-attendees-and-track-attendance-for-your-Meetup-event-on-the-web · https://www.meetup.com/blog/new-to-meetup-plus-october-2024/ · https://help.meetup.com/hc/en-us/articles/39488631024909-Learning-about-your-group-members · https://help.meetup.com/hc/en-us/articles/39234367565709-Reviewing-an-attendees-list · https://help.meetup.com/hc/en-us/articles/360002921751-Key-differences-between-Public-Groups-and-Private-Groups · https://help.meetup.com/hc/en-us/articles/360001655712-Account-privacy-settings · https://help.meetup.com/hc/en-us/articles/360002897712-Meetup-groups-and-events-policies · https://help.meetup.com/hc/en-us/articles/360002897532-Usage-and-content-policies-Rules-for-using-Meetup · https://www.meetup.com/blog/how-to-get-people-to-show-up-to-your-events/
- Facebook: https://www.facebook.com/help/151154081619755
- Eventbrite (snippet): https://www.eventbrite.co.uk/help/en-gb/articles/362073/permissions-definitions/
- Posh: https://support.posh.vip/en/articles/10723775-take-control-of-your-privacy-settings
- Timeleft: https://timeleft.com/blog/dinner-with-strangers/ · https://help.timeleft.com/hc/en-150/articles/14235856225436-When-Will-I-See-My-Event-Details (snippet)
- Strava: https://support.strava.com/hc/en-us/articles/216918347-Group-Activities-Privacy-Controls
- Couchsurfing (snippet): https://support.couchsurfing.org/hc/en-us/articles/50048775643035-Is-Couchsurfing-Safe-Your-Questions-Answered · https://support.couchsurfing.org/hc/en-us/articles/50050230785947-Safety-Tips-for-Women-Travelers
- Bumble (snippet): https://bumble.com/the-buzz/bumble-protect-information

Press, criticism and incidents
- https://worldspiritsockpuppet.substack.com/p/things-i-hate-about-partiful/comments
- https://develop.vice.com/en/article/partiful-mutuals-out-of-control/
- https://techcrunch.com/2025/10/04/event-startup-partiful-wasnt-stripping-gps-locations-from-user-uploaded-photos/
- https://techcrunch.com/2025/09/18/bumble-bffs-revamped-app-is-here-focusing-on-friend-groups-and-community-building
- https://gcn.com/friendship-platform-used-million-people-free/21747/
- https://www.cyclingweekly.com/news/latest-news/strava-removes-automatic-flybys-after-safety-concerns-472797 · https://dcrainmaker.com/2020/10/strava-flyby-feature.html
- https://thenextweb.com/news/foursquare-bans-creepy-app-girls-around-me-for-api-violation · https://www.theregister.com/2012/04/02/girls_around_me_foursquare_app/ · https://www.nbcnews.com/tech/tech-news/girls-around-me-developer-defends-app-flna619588 (snippet)
- https://search.ftc.gov/business-guidance/blog/2018/02/venmo-settlement-addresses-availability-funds-privacy-practices-glb?page=1 (snippet) · https://cdt.org/insights/the-ftc-venmo-privacy-settlement-is-all-about-design/ (snippet)
- https://atxtoday.6amcity.com/culture/go-to-dinner-with-strangers-in-austin-with-timeleft (snippet)

Principles and research
- https://thesedonaconference.org/sites/default/files/conference_papers/Recommended%20%5B08b%5D%20Privacy%20By%20Design_Cavoukian.pdf
- https://en.wikipedia.org/wiki/Contextual_integrity · https://nissenbaum.tech.cornell.edu/papers/Contextual%20Integrity%20Up%20and%20Down.pdf
- https://pmc.ncbi.nlm.nih.gov/articles/PMC3607247
- https://www.techsafety.org/location-tracking · https://esafety.gov.au/key-topics/domestic-family-violence/online-safety-checklist
- https://www.pewresearch.org/internet/2023/02/02/americans-views-on-online-dating/ · https://www.pewresearch.org/internet/2023/02/02/the-experiences-of-u-s-online-daters/
- https://ideas.repec.org/a/oup/jconrs/v42y2015i2p266-283..html · https://www.rhsmith.umd.edu/research/inhibited-about-bowling-alone
- https://papers.ssrn.com/abstract=2624181
- https://www.pcma.org/group-interaction-priya-parker-magic-numbers/
- https://en.wikipedia.org/wiki/Mundo_Lingo

Vietnam law
- https://fpf.org/wp-content/uploads/2026/01/January-2026-FPF-Issue-Brief-Making-Sense-of-Vietnams-Latest-Data-Protection-and-Governance-Regime-1.pdf
- https://www.ey.com/en_vn/technical/tax/tax-and-law-updates/legal-alert-march-2026-decree-no-356-2025-nd-cp-providing-detailed-guidance-for-implementation-of-personal-data-protection-law
- https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/13/
- https://english.luatvietnam.vn/decree-no-356-2025-nd-cp-dated-december-31-2025-of-the-government-detailing-a-number-of-articles-and-measures-for-the-implementation-of-the-law-on-p-422896-doc1.html
- https://english.luatvietnam.vn/legal-updates/new-features-of-decree-356-2025-compared-with-decree-13-2023-on-personal-data-protection-892-106712-article.html
- https://english.luatvietnam.vn/legal-updates/social-media-platforms-must-not-eavesdrop-or-read-users-messages-without-consent-892-103040-article.html
- https://luatvietnam.vn/linh-vuc-khac/su-im-lang-cua-chu-the-du-lieu-co-duoc-coi-la-dong-y-khong-883-103801-article.html
- https://lsvn.vn/truong-hop-duoc-cong-khai-du-lieu-ca-nhan-a160293.html

Zalo and in-app browsers
- https://zalo.me/en/product/zalo · https://news.tuoitre.vn/vietnams-80-million-user-messaging-giant-zalo-puts-spotlight-on-parent-vngs-business-103251229150347905.htm
- https://whatmyuseragent.com/apps/mobile-app-zalo · https://explore.whatismybrowser.com/useragents/parse/1152527-zalo-android-samsung-sm-a127f-webkit
- https://raw.githubusercontent.com/shalanah/inapp-spy/main/src/regexAppName.ts
- https://link.boo/guides/in-app-browser-cookies-explained
- https://blog.master.dev/the-pitfalls-of-in-app-browsers/
- https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/
- https://community.auth0.com/t/403-disallowed-useragent-for-web-login-from-embedded-browsers/55074
- https://logto.io/oauth-providers-explorer/zalo · https://unpkg.com/@warriorteam/redai-zalo-sdk@1.11.1/docs/AUTHENTICATION.md
- https://www.thegioididong.com/tin-tuc/cach-mo-link-tren-zalo-bang-chrome-1548614
- https://bugs.webkit.org/show_bug.cgi?id=240025 · https://bugs.webkit.org/show_bug.cgi?id=292603 · https://bugs.webkit.org/show_bug.cgi?id=255852 · https://bugs.webkit.org/show_bug.cgi?id=191872 · https://christiantietze.de/posts/2023/05/safari-for-mac-url-scheme (snippet)
- https://dev.to/jplogix/escaping-instagrams-in-app-browser-on-ios-and-why-its-so-hard-58om
- https://helpv3.ladipage.vn/cac-tinh-nang-mo-rong/sua-loi-chia-se-tren-facebook-va-zalo

Evidence files used
- `docs/design/event-page/ritual-2026-12/CONTEXT.md`
- `[owner screenshot 1]`
- `[session capture, not kept] live/event.html`
