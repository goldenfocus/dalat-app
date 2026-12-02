const COPY = {
  en: {
    title: 'Host the night',
    preview: 'Rehearsal',
    event: 'One More Conversation · Amy’s',
    guestLink: 'Copy guest link',
    copied: 'Guest link copied.',
    copiedFallback: 'Copy the guest link from the field below.',
    loading: 'Loading the event…',
    denied: 'Host access is required.',
    rehearsal: 'Rehearse the guest experience',
    guide: [
      'Open the guest link in another tab. Reserve a spot and check in as a guest.',
      'Add six rehearsal guests, then start a round here. Reopen the guest link to check your table.',
      'End the round, vote yes as the guest, then finish rounds and test the morning reveal.',
    ],
    rehearsalNote: 'Rehearsal guests are fictional and always vote yes.',
    seed: 'Add 6 rehearsal guests',
    seeded: 'Rehearsal guests added',
    round: 'Round',
    controls: 'Round control',
    waiting: 'Ready for check-in',
    active: 'In progress',
    between: 'Between rounds',
    review: 'Votes remain private',
    revealed: 'Guests can open their results',
    closes: 'Voting closes',
    opens: 'Matches open',
    firstRound: 'Start first round',
    nextRound: 'Start next round',
    endRound: 'End round',
    finish: 'Finish rounds',
    confirmFinish: 'Finish the rotations and leave voting open until the deadline?',
    cancelFinish: 'Keep rounds open',
    reveal: 'Test morning reveal',
    tables: 'Current tables',
    table: 'Table',
    emptyTables: 'Table assignments appear when a round starts.',
    roster: 'Guest check-in',
    checkedIn: 'Checked in',
    checkIn: 'Check in',
    registered: 'Reserved',
    emptyRoster: 'Guests appear here after they reserve a spot.',
    simulated: 'Rehearsal guest',
    moderation: 'Reports',
    noReports: 'No reports submitted.',
    reported: 'reported',
    busy: 'Saving…',
    failure: 'That didn’t go through. Try again.',
    incompatible: 'There are no new compatible pairs among checked-in guests.',
    startLater: 'The next round cannot start yet.',
  },
  vi: {
    title: 'Điều phối buổi gặp',
    preview: 'Chạy thử',
    event: 'One More Conversation · Amy’s',
    guestLink: 'Sao chép liên kết cho khách',
    copied: 'Đã sao chép liên kết cho khách.',
    copiedFallback: 'Sao chép liên kết cho khách từ ô bên dưới.',
    loading: 'Đang tải sự kiện…',
    denied: 'Trang này dành cho người điều phối.',
    rehearsal: 'Chạy thử với vai trò khách',
    guide: [
      'Mở liên kết cho khách trong một tab khác. Đăng ký và điểm danh như khách tham dự.',
      'Thêm sáu khách thử nghiệm rồi bắt đầu lượt tại đây. Mở lại liên kết cho khách để xem số bàn.',
      'Kết thúc lượt, chọn có ở phía khách, rồi kết thúc các lượt và thử mở kết quả sáng hôm sau.',
    ],
    rehearsalNote: 'Khách thử nghiệm là nhân vật giả lập và luôn chọn có.',
    seed: 'Thêm 6 khách thử nghiệm',
    seeded: 'Đã thêm khách thử nghiệm',
    round: 'Lượt',
    controls: 'Điều phối các lượt',
    waiting: 'Sẵn sàng điểm danh',
    active: 'Đang diễn ra',
    between: 'Đang chuyển lượt',
    review: 'Lựa chọn vẫn riêng tư',
    revealed: 'Khách có thể mở kết quả',
    closes: 'Hạn chọn',
    opens: 'Mở kết quả',
    firstRound: 'Bắt đầu lượt đầu',
    nextRound: 'Bắt đầu lượt tiếp theo',
    endRound: 'Kết thúc lượt',
    finish: 'Kết thúc các lượt',
    confirmFinish: 'Kết thúc các lượt và tiếp tục nhận lựa chọn đến giờ đóng?',
    cancelFinish: 'Tiếp tục các lượt',
    reveal: 'Thử mở kết quả buổi sáng',
    tables: 'Bàn hiện tại',
    table: 'Bàn',
    emptyTables: 'Số bàn sẽ hiển thị khi lượt bắt đầu.',
    roster: 'Điểm danh khách',
    checkedIn: 'Đã điểm danh',
    checkIn: 'Điểm danh',
    registered: 'Đã đăng ký',
    emptyRoster: 'Khách sẽ xuất hiện sau khi đăng ký.',
    simulated: 'Khách thử nghiệm',
    moderation: 'Báo cáo',
    noReports: 'Chưa có báo cáo.',
    reported: 'đã báo cáo',
    busy: 'Đang lưu…',
    failure: 'Chưa lưu được. Vui lòng thử lại.',
    incompatible: 'Chưa có cặp phù hợp mới trong số khách đã điểm danh.',
    startLater: 'Chưa thể bắt đầu lượt tiếp theo.',
  },
};

function node(tag, attrs = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'onClick') element.addEventListener('click', value);
    else if (value !== false && value != null) element.setAttribute(key, value === true ? '' : value);
  }
  element.append(...children.filter((child) => child != null));
  return element;
}

function button(label, onClick, { secondary = false, disabled = false } = {}) {
  return node('button', {
    type: 'button',
    class: `sd-host-button${secondary ? ' sd-host-button-secondary' : ''}`,
    disabled,
    onClick,
  }, label);
}

export function mountHost(root, client) {
  const language = client.language === 'vi' ? 'vi' : 'en';
  const copy = COPY[language];
  const formatter = new Intl.DateTimeFormat(language, {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  let snapshot = null;
  let serialized = '';
  let pending = false;
  let notice = '';
  let actionError = '';
  let showLink = false;
  let confirmFinish = false;

  function updateTimer() {
    const clock = root.querySelector('[data-round-clock]');
    if (!clock) return;
    const seconds = Math.max(0, Math.ceil((snapshot.event.roundEndsAt - Date.now()) / 1000));
    const minutes = Math.floor(seconds / 60);
    clock.textContent = `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function receive(next) {
    if (!next?.event) return;
    const nextSerial = JSON.stringify(next);
    if (nextSerial === serialized) return;
    serialized = nextSerial;
    snapshot = next;
    if (next.event.phase === 'review' || next.event.phase === 'revealed') confirmFinish = false;
    render();
  }

  async function perform(action, payload = {}) {
    if (pending) return;
    pending = true;
    actionError = '';
    notice = '';
    render();
    try {
      const response = await client.request(action, payload);
      receive(response?.event ? response : response?.data);
      confirmFinish = false;
    } catch (error) {
      actionError = {
        'no-eligible-pairs': copy.incompatible,
        'round-not-ready': copy.startLater,
      }[error?.code] || (language === 'en' && error?.message) || copy.failure;
    } finally {
      pending = false;
      render();
    }
  }

  async function copyGuestLink() {
    try {
      await navigator.clipboard.writeText(client.guestUrl);
      notice = copy.copied;
    } catch {
      notice = copy.copiedFallback;
      showLink = true;
    }
    render();
    if (showLink) {
      const input = root.querySelector('[data-guest-link]');
      input?.focus();
      input?.select();
    }
  }

  function render() {
    const heading = node('header', { class: 'sd-host-intro' },
      node('div', {},
        node('p', { class: 'sd-host-kicker' }, copy.event),
        node('h1', {}, copy.title)),
      client.guestUrl ? button(copy.guestLink, copyGuestLink, { secondary: true }) : null);
    const statusLine = node('div', { class: 'sd-host-status', role: 'status', 'aria-live': 'polite' },
      actionError || notice || (pending ? copy.busy : ''));
    const manualLink = showLink ? node('input', {
      class: 'sd-host-link',
      value: client.guestUrl,
      readonly: true,
      'aria-label': copy.guestLink,
      'data-guest-link': '',
    }) : null;

    if (!snapshot?.host) {
      root.replaceChildren(node('div', { class: 'sd-host' },
        heading, statusLine, manualLink,
        node('p', { class: 'sd-host-muted' }, snapshot ? copy.denied : copy.loading)));
      return;
    }

    const { event, host } = snapshot;
    const hasBegun = event.roundNumber > 0;
    const roundsOpen = event.phase === 'registration' || event.phase === 'live';
    const inRound = Boolean(event.roundEndsAt);
    const checkedIn = host.guests.filter((guest) => guest.checkedIn).length;
    const hasDemo = host.guests.some((guest) => guest.demo);
    const roundStatus = {
      registration: copy.waiting,
      live: inRound ? copy.active : copy.between,
      review: copy.review,
      revealed: copy.revealed,
    }[event.phase];
    const controls = [];

    if (roundsOpen) {
      if (inRound) controls.push(button(copy.endRound, () => perform('endRound'), { disabled: pending }));
      else if (event.roundNumber < event.roundLimit) {
        controls.push(button(hasBegun ? copy.nextRound : copy.firstRound, () => perform('startRound'), {
          disabled: pending || checkedIn < 2,
        }));
      }
      if (hasBegun && !confirmFinish) controls.push(button(copy.finish, () => {
        confirmFinish = true;
        render();
        root.querySelector('[data-confirmation] button')?.focus();
      }, { secondary: true, disabled: pending }));
    } else if (client.preview && event.phase === 'review') {
      controls.push(button(copy.reveal, () => perform('advancePreviewTime'), { disabled: pending }));
    }

    const controlPanel = node('section', { class: 'sd-host-panel', 'aria-labelledby': 'sd-host-controls' },
      node('div', { class: 'sd-host-panel-lead' },
        node('div', {},
          node('h2', { id: 'sd-host-controls' }, copy.controls),
          node('p', { class: 'sd-host-muted' }, roundStatus)),
        inRound ? node('time', { class: 'sd-host-clock', 'data-round-clock': '' }) : null),
      hasBegun ? node('p', { class: 'sd-host-round' }, `${copy.round} ${event.roundNumber} / ${event.roundLimit}`) : null,
      node('div', { class: 'sd-host-actions' }, ...controls),
      confirmFinish ? node('div', { class: 'sd-host-confirmation', 'data-confirmation': '' },
        node('p', {}, copy.confirmFinish),
        node('div', { class: 'sd-host-actions' },
          button(copy.finish, () => perform('finishRounds'), { disabled: pending }),
          button(copy.cancelFinish, () => {
            confirmFinish = false;
            render();
          }, { secondary: true }))) : null,
      node('dl', { class: 'sd-host-times' },
        node('div', {}, node('dt', {}, copy.closes), node('dd', {}, formatter.format(event.voteClosesAt))),
        node('div', {}, node('dt', {}, copy.opens), node('dd', {}, formatter.format(event.revealAt)))));

    const tablePanel = node('section', { class: 'sd-host-panel', 'aria-labelledby': 'sd-host-tables' },
      node('h2', { id: 'sd-host-tables' }, copy.tables),
      host.tables.length ? node('ol', { class: 'sd-host-table-grid' }, ...host.tables.map(({ table, people }) =>
        node('li', {},
          node('span', { class: 'sd-host-kicker' }, `${copy.table} ${table}`),
          node('p', {}, people.map((guest) => guest.name).join(' & '))))) :
        node('p', { class: 'sd-host-muted' }, copy.emptyTables));

    const roster = [...host.guests].sort((first, second) =>
      Number(Boolean(first.demo)) - Number(Boolean(second.demo)) ||
      Number(first.checkedIn) - Number(second.checkedIn) ||
      first.name.localeCompare(second.name, language));
    const rosterPanel = node('section', { class: 'sd-host-panel', 'aria-labelledby': 'sd-host-roster' },
      node('div', { class: 'sd-host-panel-lead' },
        node('h2', { id: 'sd-host-roster' }, copy.roster),
        node('p', { class: 'sd-host-tally' }, `${checkedIn} / ${roster.length} ${copy.checkedIn.toLowerCase()}`)),
      roster.length ? node('ul', { class: 'sd-host-roster' }, ...roster.map((guest) => node('li', {},
        node('div', {},
          node('strong', {}, guest.name),
          guest.demo ? node('span', { class: 'sd-host-muted' }, copy.simulated) : null),
        guest.checkedIn ? node('span', { class: 'sd-host-checked' }, copy.checkedIn) :
          roundsOpen ? button(copy.checkIn, () => perform('hostCheckIn', { guestId: guest.id }), {
            secondary: true, disabled: pending,
          }) : node('span', { class: 'sd-host-muted' }, copy.registered)))) :
        node('p', { class: 'sd-host-muted' }, copy.emptyRoster));

    const demoPanel = client.preview ? node('section', {
      class: 'sd-host-panel sd-host-guide',
      'aria-labelledby': 'sd-host-guide',
    },
      node('p', { class: 'sd-host-kicker' }, copy.preview),
      node('h2', { id: 'sd-host-guide' }, copy.rehearsal),
      node('ol', {}, ...copy.guide.map((step) => node('li', {}, step))),
      node('p', { class: 'sd-host-muted' }, copy.rehearsalNote),
      !hasBegun && !hasDemo && roundsOpen ? button(copy.seed, () => perform('seedDemo'), {
        secondary: true, disabled: pending,
      }) : hasDemo ? node('p', { class: 'sd-host-checked' }, copy.seeded) : null) : null;

    const reportPanel = Array.isArray(host.reports) ? node('section', {
      class: 'sd-host-panel',
      'aria-labelledby': 'sd-host-moderation',
    },
      node('h2', { id: 'sd-host-moderation' }, copy.moderation),
      host.reports.length ? node('ul', { class: 'sd-host-reports' }, ...host.reports.map((report) => node('li', {},
        node('strong', {}, `${report.reporter} ${copy.reported} ${report.subject}`),
        node('span', { class: 'sd-host-muted' }, formatter.format(report.at)),
        node('p', {}, report.reason)))) : node('p', { class: 'sd-host-muted' }, copy.noReports)) : null;

    root.replaceChildren(node('div', { class: 'sd-host' },
      heading, statusLine, manualLink,
      node('div', { class: 'sd-host-grid' },
        controlPanel, demoPanel, tablePanel, rosterPanel, reportPanel)));
    updateTimer();
  }

  render();
  const unsubscribe = client.subscribe(receive);
  const interval = setInterval(updateTimer, 1000);
  return () => {
    if (typeof unsubscribe === 'function') unsubscribe();
    clearInterval(interval);
  };
}
