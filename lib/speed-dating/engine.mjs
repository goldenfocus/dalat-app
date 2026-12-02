const ROUND_LIMIT = 6;
const ROUND_MS = 5 * 60_000;
const GENDERS = ['woman', 'man', 'nonbinary', 'another'];
const LANGUAGES = ['en', 'vi'];
const HOST_ACTIONS = new Set([
  'seedDemo', 'startRound', 'endRound', 'finishRounds', 'advancePreviewTime', 'hostCheckIn',
]);
const DEMO_GUESTS = [
  ['Mai', 31, 'woman'],
  ['Minh', 33, 'man'],
  ['Linh', 29, 'woman'],
  ['Alex', 32, 'nonbinary'],
  ['Jordan', 34, 'another'],
  ['An', 30, 'man'],
];

export function initialState({ preview = false, startsAt, voteClosesAt, revealAt }) {
  if (![startsAt, voteClosesAt, revealAt].every(Number.isFinite) ||
    startsAt >= voteClosesAt || voteClosesAt >= revealAt) {
    throw new Error('The event timestamps must be in chronological order.');
  }
  return {
    preview,
    startsAt,
    voteClosesAt,
    revealAt,
    previewNow: 0,
    finished: false,
    guests: [],
    rounds: [],
    chats: [],
    reports: [],
  };
}

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function phaseAt(state, now) {
  if (now >= state.revealAt) return 'revealed';
  if (state.finished || now >= state.voteClosesAt) return 'review';
  return state.rounds.length ? 'live' : 'registration';
}

function activeRound(state, now) {
  const round = state.rounds.at(-1);
  return !state.finished && round?.endsAt > now && now < state.voteClosesAt ? round : null;
}

function person(guest) {
  return { name: guest.name, age: guest.age };
}

function partnerId(pair, guestId) {
  return pair.people.find((id) => id !== guestId);
}

function pairForGuest(pair, guestId) {
  return !pair.void && pair.people.includes(guestId);
}

function getVote(pair, guestId) {
  return pair.votes[pair.people.indexOf(guestId)] ?? null;
}

function isMutual(pair) {
  return !pair.void && pair.votes.every((vote) => vote === 'yes');
}

function getGuest(state, id) {
  return state.guests.find((guest) => guest.id === id);
}

function getChat(state, id) {
  return state.chats.find((chat) => chat.id === id);
}

function allPairs(state) {
  return state.rounds.flatMap((round) => round.pairs);
}

function snapshot(state, actor, now) {
  const phase = phaseAt(state, now);
  const current = activeRound(state, now);
  const event = {
    phase,
    roundNumber: state.rounds.length,
    roundLimit: ROUND_LIMIT,
    startsAt: state.startsAt,
    voteClosesAt: state.voteClosesAt,
    revealAt: state.revealAt,
    roundEndsAt: current?.endsAt ?? null,
  };
  if (actor?.host) {
    return {
      event,
      guest: null,
      host: {
        guests: state.guests.map((guest) => ({
          id: guest.id,
          ...person(guest),
          checkedIn: guest.checkedIn,
          ...(state.preview && guest.demo ? { demo: true } : {}),
        })),
        tables: (current?.pairs ?? []).filter((pair) => !pair.void).map((pair) => ({
          table: pair.table,
          people: pair.people.map((id) => ({ id, name: getGuest(state, id).name })),
        })),
        ...(actor.moderator ? { reports: state.reports.map((report) => ({
          reporter: getGuest(state, report.reporter).name,
          subject: getGuest(state, report.subject).name,
          reason: report.reason,
          at: report.at,
        })) } : {}),
      },
    };
  }
  const guest = getGuest(state, actor?.id);
  if (!guest) return { event, guest: null };

  const paired = allPairs(state).filter((pair) => pairForGuest(pair, guest.id));
  const assignment = current?.pairs.find((pair) => pairForGuest(pair, guest.id));
  const withPartner = (pair) => ({
    id: pair.id,
    round: pair.round,
    partner: person(getGuest(state, partnerId(pair, guest.id))),
  });
  return {
    event,
    guest: {
      id: guest.id,
      ...person(guest),
      checkedIn: guest.checkedIn,
      assignment: assignment ? {
        ...withPartner(assignment),
        table: assignment.table,
        endsAt: current.endsAt,
      } : null,
      ballots: paired.filter((pair) => pair.round !== current?.number).map((pair) => ({
        ...withPartner(pair),
        vote: getVote(pair, guest.id),
      })),
      matches: phase === 'revealed' ? paired.filter(isMutual).flatMap((pair) => {
        const chat = getChat(state, pair.id);
        if (chat?.blockedBy && chat.blockedBy !== guest.id) return [];
        return [{
          id: pair.id,
          partner: person(getGuest(state, partnerId(pair, guest.id))),
          messages: chat?.blockedBy ? [] : (chat?.messages ?? []).map((message) => ({
            id: message.id,
            text: message.text,
            mine: message.from === guest.id,
            at: message.at,
          })),
          ...(chat?.blockedBy ? { blocked: true } : {}),
        }];
      }) : [],
    },
  };
}

function valueList(value, options) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => !options.includes(item))) {
    fail(400, 'invalid-preferences', 'Choose valid dating preferences and languages.');
  }
  return [...new Set(value)];
}

function textValue(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function register(state, actor, payload, now) {
  if (!actor?.id) fail(401, 'sign-in-required', 'Sign in to reserve your spot.');
  if (state.finished || now >= state.voteClosesAt) fail(409, 'registration-closed', 'Registration is closed.');
  const existing = getGuest(state, actor.id);
  if (existing) return false;
  if (state.guests.filter((guest) => !guest.demo).length >= 40) {
    fail(409, 'event-full', 'All speed-dating seats are reserved.');
  }
  const { age, gender } = payload;
  const name = textValue(payload.name, 60);
  if (!name || !Number.isInteger(age) || age < 18 || age > 120 || !GENDERS.includes(gender)) {
    fail(400, 'invalid-registration', 'Enter a name, age from 18 to 120, and a gender.');
  }
  state.guests.push({
    id: actor.id,
    name,
    age,
    gender,
    interestedIn: valueList(payload.interestedIn, GENDERS),
    languages: valueList(payload.languages, LANGUAGES),
    intent: textValue(payload.intent, 300),
    reminder: payload.reminder === true,
    checkedIn: false,
  });
  return true;
}

function canPair(first, second) {
  return first.interestedIn.includes(second.gender) &&
    second.interestedIn.includes(first.gender) &&
    first.languages.some((language) => second.languages.includes(language));
}

// Edmonds' blossom search finds maximum-cardinality rounds even when dating
// preferences don't form two disjoint groups. Vertex order breaks ties in favor
// of guests with fewer completed dates, then fewer remaining options.
function maximumPairs(adjacency) {
  const size = adjacency.length;
  const matched = Array(size).fill(-1);

  for (let root = 0; root < size; root += 1) {
    if (matched[root] !== -1) continue;
    const parent = Array(size).fill(-1);
    const base = Array.from({ length: size }, (_, index) => index);
    const queued = Array(size).fill(false);
    const queue = [root];
    queued[root] = true;

    function commonBase(first, second) {
      const path = new Set();
      let current = first;
      for (;;) {
        current = base[current];
        path.add(current);
        if (matched[current] === -1) break;
        current = parent[matched[current]];
      }
      current = second;
      while (!path.has(base[current])) current = parent[matched[base[current]]];
      return base[current];
    }

    function markBranch(vertex, blossomBase, child, blossom) {
      while (base[vertex] !== blossomBase) {
        blossom.add(base[vertex]);
        blossom.add(base[matched[vertex]]);
        parent[vertex] = child;
        child = matched[vertex];
        vertex = parent[child];
      }
    }

    let endpoint = -1;
    for (let index = 0; index < queue.length && endpoint === -1; index += 1) {
      const vertex = queue[index];
      for (const neighbor of adjacency[vertex]) {
        if (base[vertex] === base[neighbor] || matched[vertex] === neighbor) continue;
        if (neighbor === root || (matched[neighbor] !== -1 && parent[matched[neighbor]] !== -1)) {
          const blossomBase = commonBase(vertex, neighbor);
          const blossom = new Set();
          markBranch(vertex, blossomBase, neighbor, blossom);
          markBranch(neighbor, blossomBase, vertex, blossom);
          for (let item = 0; item < size; item += 1) {
            if (!blossom.has(base[item])) continue;
            base[item] = blossomBase;
            if (queued[item]) continue;
            queued[item] = true;
            queue.push(item);
          }
        } else if (parent[neighbor] === -1) {
          parent[neighbor] = vertex;
          if (matched[neighbor] === -1) {
            endpoint = neighbor;
            break;
          }
          const next = matched[neighbor];
          queued[next] = true;
          queue.push(next);
        }
      }
    }

    while (endpoint !== -1) {
      const previous = parent[endpoint];
      const next = matched[previous];
      matched[endpoint] = previous;
      matched[previous] = endpoint;
      endpoint = next;
    }
  }
  return matched.flatMap((partner, index) => partner > index ? [[index, partner]] : []);
}

function planRound(state) {
  const checkedIn = state.guests.filter((guest) => guest.checkedIn);
  const previous = allPairs(state);
  const met = new Map(checkedIn.map((guest) => [guest.id, new Set()]));
  const dates = new Map(checkedIn.map((guest) => [guest.id, 0]));
  for (const pair of previous) {
    for (const id of pair.people) {
      met.get(id)?.add(partnerId(pair, id));
      if (!pair.void && dates.has(id)) dates.set(id, dates.get(id) + 1);
    }
  }
  const options = new Map(checkedIn.map((guest) => [
    guest.id,
    new Set(checkedIn.filter((peer) => peer.id !== guest.id &&
      !met.get(guest.id).has(peer.id) && canPair(guest, peer)).map((peer) => peer.id)),
  ]));
  const ordered = [...checkedIn].sort((first, second) =>
    Number(Boolean(first.demo)) - Number(Boolean(second.demo)) ||
    dates.get(first.id) - dates.get(second.id) ||
    options.get(first.id).size - options.get(second.id).size);
  const adjacency = ordered.map((guest) => ordered.flatMap((peer, index) =>
    options.get(guest.id).has(peer.id) ? [index] : []));
  return maximumPairs(adjacency).map((indexes) => indexes.map((index) => ordered[index]));
}

function startRound(state, now) {
  if (state.finished || now >= state.voteClosesAt) fail(409, 'rounds-closed', 'The dating rounds are closed.');
  if ((!state.preview && now < state.startsAt) || activeRound(state, now)) {
    fail(409, 'round-not-ready', 'The next round cannot start yet.');
  }
  const number = state.rounds.length + 1;
  if (number > ROUND_LIMIT) fail(409, 'round-limit', 'All scheduled rounds are complete.');
  const pairs = planRound(state);
  if (!pairs.length) fail(409, 'no-eligible-pairs', 'There are no new compatible pairs among checked-in guests.');

  const pastTable = new Map((state.rounds.at(-1)?.pairs ?? []).filter((pair) => !pair.void)
    .flatMap((pair) => pair.people.map((id) => [id, pair.table])));
  const used = new Set();
  const assigned = pairs.map((pair) => {
    const table = pair.map((guest) => pastTable.get(guest.id))
      .find((prior) => prior && prior <= pairs.length && !used.has(prior));
    if (table) used.add(table);
    return { pair, table };
  });
  const available = pairs.map((_, index) => index + 1).filter((table) => !used.has(table));
  state.rounds.push({
    number,
    endsAt: now + ROUND_MS,
    pairs: assigned.map(({ pair, table }) => {
      const assignedTable = table ?? available.shift();
      return {
        id: `r${number}-t${assignedTable}`,
        round: number,
        table: assignedTable,
        people: pair.map((guest) => guest.id),
        votes: pair.map((guest) => state.preview && guest.demo ? 'yes' : null),
        void: false,
      };
    }).sort((first, second) => first.table - second.table),
  });
}

function seedDemo(state) {
  if (state.finished || state.rounds.length) fail(409, 'rehearsal-started', 'Seed demo guests before starting the first round.');
  if (state.guests.some((guest) => guest.demo)) return false;
  state.guests.push(...DEMO_GUESTS.map(([name, age, gender], index) => ({
    id: `rehearsal-guest-${index + 1}`,
    name,
    age,
    gender,
    interestedIn: [...GENDERS],
    languages: [...LANGUAGES],
    checkedIn: true,
    demo: true,
  })));
  return true;
}

function checkIn(state, guest, now) {
  if (guest.checkedIn) return false;
  if (state.finished || now >= state.voteClosesAt) fail(409, 'check-in-closed', 'Check-in has closed.');
  guest.checkedIn = true;
  return true;
}

function performHostAction(state, actor, action, payload, now) {
  if (!actor?.host) fail(403, 'host-required', 'Only the host controls the rounds.');
  if (action === 'hostCheckIn') {
    const guest = getGuest(state, payload.guestId);
    if (!guest) fail(404, 'guest-unavailable', 'Find a registered guest to check in.');
    return checkIn(state, guest, now);
  }
  if (action === 'seedDemo' || action === 'advancePreviewTime') {
    if (!state.preview || !actor.preview) fail(403, 'preview-required', 'This action is available only in a rehearsal.');
    if (action === 'seedDemo') return seedDemo(state);
    if (!state.finished || now >= state.revealAt) {
      fail(409, 'reveal-not-ready', 'Finish the rehearsal rounds before opening results.');
    }
    state.previewNow = state.revealAt;
    return true;
  }
  if (action === 'startRound') {
    startRound(state, now);
    return true;
  }
  const current = activeRound(state, now);
  if (action === 'endRound') {
    if (!current) return false;
    current.endsAt = now;
    return true;
  }
  if (state.finished) return false;
  if (!state.rounds.length) fail(409, 'no-rounds', 'Start a round before ending the rotations.');
  if (current) current.endsAt = now;
  state.finished = true;
  return true;
}

function guestBallot(state, guest, id) {
  const pair = allPairs(state).find((item) => item.id === id && pairForGuest(item, guest.id));
  if (!pair) fail(404, 'assignment-unavailable', 'This round assignment is unavailable.');
  return pair;
}

function verifiedChat(state, guest, matchId, now) {
  if (phaseAt(state, now) !== 'revealed') fail(403, 'results-locked', 'Matches open after the event.');
  const pair = allPairs(state).find((item) =>
    item.id === matchId && pairForGuest(item, guest.id) && isMutual(item));
  if (!pair) fail(404, 'match-unavailable', 'This conversation is unavailable.');
  let chat = getChat(state, pair.id);
  if (chat?.blockedBy && chat.blockedBy !== guest.id) {
    fail(404, 'match-unavailable', 'This conversation is unavailable.');
  }
  if (!chat) chat = { id: pair.id, blockedBy: null, messages: [] };
  return { pair, chat };
}

function performGuestAction(state, actor, action, payload, now) {
  if (actor?.host) fail(403, 'guest-required', 'Use a guest session to take part in the dates.');
  if (action === 'register') return register(state, actor, payload, now);
  const guest = getGuest(state, actor?.id);
  if (!guest || guest.demo) fail(401, 'registration-required', 'Reserve a spot to take part.');
  if (action === 'checkIn') return checkIn(state, guest, now);
  if (action === 'vote' || action === 'leaveRound') {
    const pair = guestBallot(state, guest, payload.assignmentId);
    const active = activeRound(state, now);
    if (action === 'leaveRound') {
      if (pair.round !== active?.number) fail(409, 'round-inactive', 'This round has already ended.');
      pair.void = true;
      return true;
    }
    if (now >= state.voteClosesAt || pair.round === active?.number) {
      fail(409, 'voting-unavailable', 'Voting is available after your round and before voting closes.');
    }
    if (!['yes', 'pass'].includes(payload.vote)) fail(400, 'invalid-vote', 'Choose yes or pass.');
    if (getVote(pair, guest.id) === payload.vote) return false;
    pair.votes[pair.people.indexOf(guest.id)] = payload.vote;
    return true;
  }

  const { pair, chat } = verifiedChat(state, guest, payload.matchId, now);
  if (action === 'sendMessage') {
    if (chat.blockedBy) fail(403, 'conversation-blocked', 'This conversation is closed.');
    const text = textValue(payload.text, 2000);
    if (!text) fail(400, 'empty-message', 'Enter a message.');
    if (chat.messages.length >= 500) fail(409, 'conversation-full', 'This conversation has reached its message limit.');
    chat.messages.push({ id: `${chat.id}-m${chat.messages.length + 1}`, text, from: guest.id, at: now });
  } else if (action === 'blockMatch') {
    if (chat.blockedBy) return false;
    chat.blockedBy = guest.id;
  } else {
    const reason = textValue(payload.reason, 1000);
    if (!reason) fail(400, 'report-reason-required', 'Describe what happened.');
    if (state.reports.some((report) => report.matchId === chat.id && report.reporter === guest.id)) return false;
    state.reports.push({ matchId: chat.id, reporter: guest.id, subject: partnerId(pair, guest.id), reason, at: now });
    chat.blockedBy = guest.id;
  }
  if (!getChat(state, chat.id)) state.chats.push(chat);
  return true;
}

const GUEST_ACTIONS = new Set([
  'register', 'checkIn', 'vote', 'leaveRound', 'sendMessage', 'blockMatch', 'reportMatch',
]);

export function dispatch(state, { action, payload = {}, actor = null, now }) {
  if (!Number.isFinite(now)) throw new Error('A valid event clock is required.');
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    fail(400, 'invalid-payload', 'An object is required.');
  }
  const clock = Math.max(now, state.preview ? state.previewNow : 0);
  let changed = false;
  if (HOST_ACTIONS.has(action)) changed = performHostAction(state, actor, action, payload, clock);
  else if (GUEST_ACTIONS.has(action)) changed = performGuestAction(state, actor, action, payload, clock);
  else if (action !== 'state') fail(400, 'unknown-action', 'This action is unavailable.');
  return { data: snapshot(state, actor, Math.max(clock, state.previewNow)), changed };
}
