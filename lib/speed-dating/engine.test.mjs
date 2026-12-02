import assert from 'node:assert/strict';
import test from 'node:test';
import { dispatch, initialState } from './engine.mjs';

const START = Date.parse('2026-12-09T18:00:00+07:00');
const VOTE_CUTOFF = Date.parse('2026-12-10T09:30:00+07:00');
const REVEAL = Date.parse('2026-12-10T10:00:00+07:00');
const HOST = { id: 'host', host: true };
const MODERATOR = { ...HOST, moderator: true };
const PREVIEW_HOST = { ...HOST, preview: true };

function event(preview = false) {
  return initialState({ preview, startsAt: START, voteClosesAt: VOTE_CUTOFF, revealAt: REVEAL });
}

function command(state, actor, action = 'state', payload = {}, now = START) {
  return dispatch(state, { actor, action, payload, now }).data;
}

function enroll(state, name, gender, interestedIn, languages = ['en']) {
  const actor = { id: name.toLowerCase(), host: false };
  command(state, actor, 'register', { name, age: 32, gender, interestedIn, languages, reminder: true });
  command(state, actor, 'checkIn');
  return actor;
}

function pair(state) {
  const mai = enroll(state, 'Mai', 'woman', ['man'], ['en', 'vi']);
  const minh = enroll(state, 'Minh', 'man', ['woman'], ['vi']);
  return [mai, minh];
}

test('check-in persists, each live assignment is scoped, and late arrivals cannot replace the frozen pair', () => {
  const state = event();
  const [mai, minh] = pair(state);
  assert.throws(() => command(state, null, 'register'), { status: 401 });
  assert.throws(() => command(state, mai, 'startRound'), { status: 403 });
  const live = command(state, HOST, 'startRound');
  assert.equal(live.event.phase, 'live');
  assert.deepEqual(live.host.tables, [{ table: 1, people: [{ id: mai.id, name: 'Mai' }, { id: minh.id, name: 'Minh' }] }]);
  const reopened = command(state, { ...mai }, 'state', {}, START + 30_000);
  assert.equal(reopened.guest.checkedIn, true);
  assert.equal(reopened.guest.assignment.partner.name, 'Minh');
  assert.equal(reopened.guest.ballots.length, 0);
  assert.deepEqual(Object.keys(command(state, null)).sort(), ['event', 'guest']);

  const late = enroll(state, 'Late', 'woman', ['man'], ['vi']);
  assert.equal(command(state, late).guest.assignment, null);
  assert.deepEqual(command(state, HOST).host.tables, live.host.tables);
  assert.throws(() => command(state, mai, 'vote', { assignmentId: reopened.guest.assignment.id, vote: 'yes' }), {
    code: 'voting-unavailable',
  });
  const second = command(state, HOST, 'startRound', {}, START + 5 * 60_000);
  assert.equal(second.event.roundNumber, 2);
  assert.deepEqual(second.host.tables[0].people.map((guest) => guest.name).sort(), ['Late', 'Minh']);
});

test('server enforces the voting cutoff, timed reveal and member-only match chat', () => {
  const state = event();
  const [mai, minh] = pair(state);
  command(state, HOST, 'startRound');
  command(state, HOST, 'finishRounds', {}, START + 30_000);
  const id = command(state, mai, 'state', {}, START + 31_000).guest.ballots[0].id;
  command(state, mai, 'vote', { assignmentId: id, vote: 'yes' }, START + 31_000);
  command(state, minh, 'vote', { assignmentId: id, vote: 'yes' }, VOTE_CUTOFF - 1);

  const review = command(state, mai, 'state', {}, VOTE_CUTOFF);
  assert.equal(review.event.phase, 'review');
  assert.deepEqual(review.guest.matches, []);
  assert.equal(review.guest.ballots[0].vote, 'yes');
  assert.deepEqual(Object.keys(command(state, HOST).host).sort(), ['guests', 'tables']);
  assert.throws(() => command(state, mai, 'vote', { assignmentId: id, vote: 'pass' }, VOTE_CUTOFF), {
    code: 'voting-unavailable',
  });
  assert.throws(() => command(state, mai, 'sendMessage', { matchId: id, text: 'Hi' }, REVEAL - 1), {
    code: 'results-locked',
  });
  assert.throws(() => command(state, HOST, 'advancePreviewTime'), { code: 'preview-required' });
  assert.equal(command(state, mai, 'state', {}, REVEAL).guest.matches[0].partner.name, 'Minh');
  const sent = command(state, mai, 'sendMessage', { matchId: id, text: 'Coffee?' }, REVEAL);
  assert.equal(sent.guest.matches[0].messages[0].mine, true);
  assert.equal(command(state, minh, 'state', {}, REVEAL).guest.matches[0].messages[0].mine, false);
  assert.throws(() => command(state, { id: 'elsewhere' }, 'sendMessage', { matchId: id, text: 'Hi' }, REVEAL), {
    code: 'registration-required',
  });

  command(state, minh, 'reportMatch', { matchId: id, reason: 'Unwanted message' }, REVEAL);
  assert.deepEqual(command(state, mai, 'state', {}, REVEAL).guest.matches, []);
  assert.equal(command(state, minh, 'state', {}, REVEAL).guest.matches[0].blocked, true);
  assert.equal(command(state, HOST, 'state', {}, REVEAL).host.reports, undefined);
  assert.deepEqual(command(state, MODERATOR, 'state', {}, REVEAL).host.reports[0], {
    reporter: 'Minh', subject: 'Mai', reason: 'Unwanted message', at: REVEAL,
  });
});

test('an early leave removes the pair without removing either guest from future rounds', () => {
  const state = event();
  const [mai, minh] = pair(state);
  const alex = enroll(state, 'Alex', 'man', ['woman'], ['vi']);
  command(state, HOST, 'startRound');
  const assigned = [minh, alex].find((actor) => command(state, actor).guest.assignment);
  const id = command(state, mai).guest.assignment.id;
  assert.throws(() => command(state, assigned === minh ? alex : minh, 'vote', { assignmentId: id, vote: 'yes' }), {
    code: 'assignment-unavailable',
  });
  const left = command(state, mai, 'leaveRound', { assignmentId: id });
  assert.equal(left.guest.assignment, null);
  assert.equal(left.guest.checkedIn, true);
  assert.equal(command(state, assigned).guest.assignment, null);
  assert.deepEqual(command(state, HOST).host.tables, []);
  command(state, HOST, 'endRound');
  assert.deepEqual(command(state, mai).guest.ballots, []);
  command(state, HOST, 'startRound');
  assert.notEqual(command(state, mai).guest.assignment.partner.name, assigned.id === minh.id ? 'Minh' : 'Alex');
});

test('rehearsal seeds fictional partners for a solo adult tester and can open next-morning results early', () => {
  const state = event(true);
  const tester = enroll(state, 'Tester', 'man', ['woman']);
  assert.throws(() => command(state, tester, 'seedDemo'), { code: 'host-required' });
  assert.throws(() => command(state, HOST, 'seedDemo'), { code: 'preview-required' });
  command(state, PREVIEW_HOST, 'seedDemo');
  assert.equal(command(state, PREVIEW_HOST, 'seedDemo').host.guests.filter((guest) => guest.demo).length, 6);
  command(state, PREVIEW_HOST, 'startRound');
  const id = command(state, tester).guest.assignment.id;
  command(state, PREVIEW_HOST, 'endRound');
  command(state, tester, 'vote', { assignmentId: id, vote: 'yes' });
  command(state, PREVIEW_HOST, 'finishRounds');
  assert.equal(command(state, tester).guest.matches.length, 0);
  command(state, PREVIEW_HOST, 'advancePreviewTime');
  assert.equal(command(state, tester).guest.matches.length, 1);
});

function bruteCount(adjacency, remaining) {
  if (!remaining.length) return 0;
  const [first, ...rest] = remaining;
  return Math.max(bruteCount(adjacency, rest), ...rest.filter((peer) => adjacency[first][peer])
    .map((peer) => 1 + bruteCount(adjacency, rest.filter((candidate) => candidate !== peer))));
}

test('general-graph schedule reaches the maximum number of compatible pairs', () => {
  const genders = ['woman', 'man', 'nonbinary', 'another'];
  let seed = 31;
  function random(limit) {
    seed = (seed * 48271) % 2147483647;
    return seed % limit;
  }
  for (let sample = 0; sample < 100; sample += 1) {
    const state = event();
    const registrations = Array.from({ length: 8 }, (_, index) => {
      const gender = genders[random(genders.length)];
      const interests = genders.filter(() => random(3) > 0);
      return {
        index,
        gender,
        interestedIn: interests.length ? interests : [gender],
        languages: random(2) ? ['vi', 'en'] : ['en'],
      };
    });
    for (const person of registrations) {
      enroll(state, `Guest${person.index}`, person.gender, person.interestedIn, person.languages);
    }
    const seen = new Set();
    for (let round = 1; round <= 6; round += 1) {
      const adjacency = registrations.map((first) => registrations.map((second) =>
        first.index !== second.index && first.interestedIn.includes(second.gender) &&
        second.interestedIn.includes(first.gender) && !seen.has(`${first.index}:${second.index}`)));
      const optimal = bruteCount(adjacency, registrations.map((person) => person.index));
      if (!optimal) {
        assert.throws(() => command(state, HOST, 'startRound'), { code: 'no-eligible-pairs' });
        break;
      }
      const next = command(state, HOST, 'startRound');
      assert.equal(next.host.tables.length, optimal);
      for (const table of next.host.tables) {
        const [first, second] = table.people.map(({ name }) => Number(name.replace('Guest', '')));
        assert.equal(adjacency[first][second], true);
        seen.add(`${first}:${second}`);
        seen.add(`${second}:${first}`);
      }
      command(state, HOST, 'endRound');
    }
  }
});
