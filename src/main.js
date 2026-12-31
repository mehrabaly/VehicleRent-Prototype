import '@fontsource/great-vibes/latin-400.css';
import '@fontsource-variable/dm-sans';
import './style.css';
import { demo, init, account, rpc } from './api';
import {
  icons,
  $,
  esc,
  ic,
  btn,
  link,
  date,
  fmt,
  rs,
  field,
  select,
  form,
  table,
  badge,
  bar,
  printBtn,
  kinds,
  art,
} from './ui';
import Chart from 'chart.js/auto';
const main = $('main'),
  dialog = $('dialog'),
  header = $('header');
let a = date(1).slice(0, 10) + 'T10:00',
  z = date(4).slice(0, 10) + 'T10:00',
  type = '',
  q = '',
  page,
  me,
  office,
  boss,
  cars = [],
  people = [],
  trips = [],
  money = [],
  work = [],
  costs = [],
  users = [],
  log = [],
  chart,
  period = date().slice(0, 7),
  report = 'Payments',
  selection,
  timer,
  filter = '',
  busy = false;
const find = (arr, id) => arr.find((r) => r.id == id),
  car = (id) => find(cars, id),
  person = (id) => find(people, id),
  name = (c) => esc(c.make + ' ' + c.model),
  vehicle = (id) => (id ? name(car(id)) + ' ' + esc(car(id).plate) : 'General');
const times = (l = a, h = z) =>
  field('a', ic('calendar-days') + ' Pickup', l, 'datetime-local') +
  field('z', ic('calendar-days') + ' Return', h, 'datetime-local');
const vopts = () =>
  cars.map((c) => [c.id, c.plate + ' · ' + c.make + ' ' + c.model]);
const action = (t, id) => btn(t + ic('chevron-right'), 'detail:' + id, 'soft');
const today = () => date().slice(0, 10),
  matches = (...x) => x.join(' ').toLowerCase().includes(q.toLowerCase());
const overlaps = (b, l, h) => b.a < h && b.z > l;
function status(c, l = date() + ':00', h = date() + ':59') {
  if (!c.enabled) return 'Unavailable';
  if (
    work.some(
      (m) =>
        m.vid === c.id &&
        (m.state === 'In progress' ||
          (m.state === 'Scheduled' && overlaps(m, l, h))),
    )
  )
    return 'Service';
  return (
    trips.find(
      (t) =>
        t.vid === c.id &&
        ['Active', 'Confirmed'].includes(t.state) &&
        (overlaps(t, l, h) || (t.state === 'Active' && t.z < date())),
    )?.state || 'Available'
  );
}
function toast(t) {
  clearTimeout(timer);
  $('#toast').hidden = false;
  $('#toast').textContent = t;
  timer = setTimeout(() => ($('#toast').hidden = true), 3500);
}
function modal(t, body) {
  dialog.innerHTML = bar(t, btn('×', 'close', 'soft')) + body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  icons();
  estimate();
}
function go(r) {
  dialog.close();
  if (location.hash === '#' + r) {
    q = filter = '';
    render();
    scrollTo(0, 0);
  } else location.hash = r;
}
async function refresh() {
  const d = await rpc('read', { a, z });
  me = d.me;
  office = ['Staff', 'Owner'].includes(me?.access);
  boss = me?.access === 'Owner';
  [cars, people, trips, money, work, costs, users, log] = [
    'cars',
    'people',
    'trips',
    'money',
    'work',
    'costs',
    'users',
    'log',
  ].map((k) => d[k] || []);
}
function nav() {
  let links = office
    ? {
        dashboard: 'Dashboard',
        bookings: 'Bookings',
        fleet: 'Vehicles',
        people: 'Customers',
        service: 'Maintenance',
        payments: 'Payments',
        expenses: 'Expenses',
        ...(boss ? { reports: 'Reports', team: 'Accounts' } : {}),
      }
    : { home: 'Find a car', bookings: 'My bookings', help: 'How it works' };
  header.innerHTML = `<div class="wrap ${office ? 'office' : ''}">${link('<span class="flag" aria-hidden="true"></span>VehicleRent', 'home', 'brand')}<nav>${Object.entries(
    links,
  )
    .map(([k, v]) => link(v, k, k === page ? 'current' : ''))
    .join(
      '',
    )}</nav><div class="tools">${btn(ic(document.body.className ? 'sun' : 'moon') + '<span class="sr">Switch theme</span>', 'theme', 'icon')}${demo ? btn('All screens', 'overview', 'soft overview') : ''}${me ? btn(ic('user-round') + me.access, 'account') : btn(ic('user-round') + ' Sign in', 'login')}${btn(ic('menu') + '<span class="sr">Menu</span>', 'menu', 'icon mobile')}</div></div>`;
}
function home() {
  return `<div class="wrap"><section class="hero">
    <div class="copy"><strong><span class="dot"></span> Lahore, Pakistan</strong>
    <h1>Hit the road.</h1>
    <p>Choose your dates and find a car.<br>See the full rental price before you book.</p></div>
    <figure><div class="coupe" role="img" aria-label="Outline of a classic two-door sports car"></div>
      <figcaption><svg preserveAspectRatio="none" viewBox="0 0 90 32"><path vector-effect="non-scaling-stroke" d="M4 4L47 29H90" stroke="currentColor" fill="none"/></svg>Fig. 01　 /　Classic coupé</figcaption></figure>
  </section>
  ${form('search', times() + select('type', ic('car-front') + ' Vehicle type', ['All types', ...kinds], type), 'Search cars', '', 'search')}
  <div class="bar fleet-head"><h2>Available cars <sup id="count"></sup></h2>
  <label class="model">${ic('search')}<input type="search" id="query" placeholder="Search by model" aria-label="Search by model" value="${esc(q)}"></label></div>
  <div id="results">${catalog()}</div></div>`;
}
function catalog() {
  let list = cars.filter(
    (c) =>
      c.free &&
      (!type || type === 'All types' || type === c.kind) &&
      matches(c.make, c.model, c.kind),
  );
  return `<div class="grid">${list.map((c) => `<article><div class="meta">${badge(c.kind)}<span>${c.seats} seats　/　${esc(c.gear)}</span></div>${art(c)}<div class="foot"><div><h3>${name(c)}</h3><b>${rs(c.rate)}</b> / day</div>${btn(ic('arrow-up-right') + '<span class="sr">View ' + name(c) + '</span>', 'pick:' + c.id, 'round')}</div></article>`).join('') || '<p class="empty">No cars match. Try other dates or a different type.</p>'}</div>`;
}
function countCars() {
  if ($('#count'))
    $('#count').textContent =
      '(' + document.querySelectorAll('.grid article').length + ')';
}
function estimate() {
  let f = $('dialog form'),
    el = $('#estimate');
  if (!el || !f) return;
  let c = car(f.elements.vid.value),
    days = Math.ceil(
      (Date.parse(f.elements.z.value + 'Z') -
        Date.parse(f.elements.a.value + 'Z')) /
        86400000,
    );
  el.innerHTML =
    c && days > 0
      ? `${days} day(s) × ${rs(c.rate)} = <b>${rs(days * c.rate)}</b><br>Refundable deposit · ${rs(c.deposit)}`
      : 'Choose a car and valid dates.';
}
function booking(id, t) {
  if (!cars.length || !people.length)
    return modal(
      'Before booking',
      '<p>Add a vehicle and customer first.</p>' +
        btn('Add customer', 'customer'),
    );
  modal(
    t ? 'Change booking' : office ? 'New booking' : 'Request a vehicle',
    form(
      t ? 'edit' : 'book',
      (office
        ? select('vid', 'Vehicle', vopts(), id)
        : `<h3>${name(car(id))}</h3><input type="hidden" name="vid" value="${id}">`) +
        (t
          ? ''
          : select(
              'cid',
              'Customer',
              people.map((x) => [x.id, x.name + ' · ' + x.phone]),
            )) +
        times(t?.a.slice(0, 16), t?.z.slice(0, 16)) +
        '<p id="estimate"></p>',
      t ? 'Save changes' : 'Send request',
      t?.id,
    ),
  );
}
function tripTable(list) {
  return table(
    'Booking|Vehicle|Pickup → Return|Status|Balance|',
    list.map((t) => [
      `<b>VR-${t.id}</b><br>${esc(person(t.cid).name)}`,
      vehicle(t.vid),
      fmt(t.a) + '<br>' + fmt(t.z),
      badge(t.state === 'Active' && t.z < date() ? 'Overdue' : t.state),
      t.state === 'Cancelled' ? '—' : rs(t.balance),
      action('Open', t.id),
    ]),
  );
}
function detail(t) {
  const g = t.contract,
    id = t.id,
    button = (txt, op) => btn(txt, op + ':' + id),
    payments = money.filter((m) => m.bid == id);
  modal(
    'Booking VR-' + id,
    `${badge(t.state)} <h3>${vehicle(t.vid)}</h3>${esc(person(t.cid).name)}<p>Pickup · ${fmt(t.a)}<br>Return · ${fmt(t.z)} PKT</p>
<div class="summary">Daily rate · ${rs(t.rate)}<br>Rental fee · ${rs(t.fee)}<br>Extras · ${rs(g?.extra || 0)} ${esc(g?.reason)}<br>Paid · ${rs(t.paid)}<br><b>${t.state === 'Cancelled' ? 'Cancelled' : 'Balance · ' + rs(t.balance)}</b><hr>Deposit · ${rs(t.deposit)}　Held · ${rs(t.held)}</div>
${g ? `<h3>Agreement AG-${id}</h3>${esc(g.terms)}${g.departure ? `<p>Out · ${fmt(g.departure)} · ${g.kmout} km · ${g.fuelout}% · ${esc(g.notesout)}</p>` : ''}${g.arrival ? `<p>In · ${fmt(g.arrival)} · ${g.kmin} km · ${g.fuelin}% · ${esc(g.notesin)}</p>` : ''}` : ''}
<div class="actions">${office ? (t.state === 'Pending' ? button('Confirm', 'confirm') : '') + (['Confirmed', 'Pending'].includes(t.state) && !payments.length ? (!g ? button('Change', 'edit') : '') + button('Cancel booking', 'cancel') : '') + (t.state === 'Confirmed' ? (g ? button('Hand over', 'out') : button('Create agreement', 'agree')) : t.state === 'Active' ? button('Return car', 'back') : '') : ''}
${['Confirmed', 'Active', 'Returned'].includes(t.state) ? (office ? button('Record payment', 'pay') : button('Online payment · test', 'test')) : ''}${printBtn}</div>
${payments.map((m) => btn('Receipt R-' + m.id + ' · ' + rs(m.amount), 'receipt:' + m.id, 'soft')).join('')}`,
  );
}
function maintenanceTable(rows) {
  return table(
    'Vehicle|Work|Period|Cost|Status|',
    rows.map((m) => [
      vehicle(m.vid),
      esc(m.kind) +
        ' · ' +
        esc(m.provider) +
        '<br>' +
        esc(m.notes) +
        ' ' +
        esc(m.details),
      fmt(m.a) + '<br>' + fmt(m.z),
      rs(m.cost),
      badge(m.state === 'Scheduled' && m.a < date() ? 'Overdue' : m.state),
      m.state === 'Completed'
        ? fmt(m.finished)
        : m.state === 'Scheduled'
          ? btn('Start', 'start:' + m.id)
          : btn('Finish', 'finish:' + m.id),
    ]),
  );
}
function receipts(rows) {
  return table(
    'Receipt|Booking|Date|Method|Kind|Amount',
    rows.map((m) => [
      btn('R-' + m.id, 'receipt:' + m.id, 'soft'),
      'VR-' + m.bid,
      m.day,
      esc(m.method) + ' ' + esc(m.reference),
      m.kind,
      rs(m.amount),
    ]),
  );
}
function expenseList(rows) {
  return table(
    'Date|Category|Vehicle|Description|Cost',
    rows.map((e) => [
      e.day,
      esc(e.kind),
      vehicle(e.vid),
      esc(e.notes),
      rs(e.amount),
    ]),
  );
}
function stats(items) {
  return (
    '<div class="stats">' +
    items.map(([l, n]) => `<section>${l}<h3>${n}</h3></section>`).join('') +
    '</div>'
  );
}
function dashboard() {
  const days = Array.from({ length: 14 }, (_, i) => date(i).slice(0, 10)),
    count = (s) => trips.filter((t) => t.state === s).length;
  return (
    bar('Rental desk', btn('+ New booking', 'new')) +
    stats([
      ['Available now', cars.filter((c) => status(c) === 'Available').length],
      ['Pending', count('Pending')],
      ['Confirmed', count('Confirmed')],
      ['Active', count('Active')],
      ['In service', cars.filter((c) => status(c) === 'Service').length],
    ]) +
    (boss ? stats(totals(today().slice(0, 7))) : '') +
    bar('Fleet calendar') +
    table(
      'Vehicle|' + days.map((d) => d.slice(5)).join('|'),
      cars.map((c) => [
        vehicle(c.id),
        ...days.map((d) => {
          let s = status(c, d + 'T00:00', d + 'T23:59:59');
          return s === 'Available' ? 'Free' : badge(s);
        }),
      ]),
    ) +
    bar('Returns due', link('All bookings →', 'bookings')) +
    tripTable(
      trips
        .filter((t) => t.state === 'Active')
        .sort((x, y) => x.z.localeCompare(y.z)),
    ) +
    bar('Service reminders') +
    maintenanceTable(work.filter((m) => m.state !== 'Completed'))
  );
}
function totals(prefix) {
  const sum = (xs) => xs.reduce((s, x) => s + x.amount, 0),
    income = sum(
      money.filter((x) => x.kind === 'Rent' && x.day.startsWith(prefix)),
    ),
    cost = sum(costs.filter((x) => x.day.startsWith(prefix)));
  return [
    ['Revenue', income],
    ['Expenses', cost],
    ['Profit / loss', income - cost],
  ].map(([l, n]) => [l, rs(n), n]);
}
function reports() {
  let rows =
    report === 'Payments'
      ? receipts(money.filter((x) => x.day.startsWith(period)))
      : report === 'Expenses'
        ? expenseList(costs.filter((x) => x.day.startsWith(period)))
        : report === 'Maintenance'
          ? maintenanceTable(work.filter((x) => x.a.startsWith(period)))
          : report === 'Vehicles'
            ? table(
                'Vehicle|Added|Daily rate|Status today',
                cars
                  .filter((c) => c.created.startsWith(period))
                  .map((c) => [
                    vehicle(c.id),
                    c.created,
                    rs(c.rate),
                    status(c),
                  ]),
              )
            : tripTable(
                trips.filter(
                  (t) =>
                    t.a.startsWith(period) &&
                    (report === 'Bookings' || t.contract?.departure),
                ),
              );
  return (
    bar('Revenue & profit', printBtn) +
    form(
      'period',
      field('year', 'Year', period.slice(0, 4), 'number') +
        select(
          'month',
          'Month',
          [
            ['', 'Full year'],
            ...Array.from({ length: 12 }, (_, i) =>
              String(i + 1).padStart(2, '0'),
            ),
          ],
          period.slice(5),
        ) +
        select(
          'report',
          'List',
          [
            'Payments',
            'Expenses',
            'Bookings',
            'Rentals',
            'Maintenance',
            'Vehicles',
          ],
          report,
        ),
      'Show',
    ) +
    bar(period) +
    stats(totals(period)) +
    '<div class="plot"><canvas></canvas></div>' +
    bar(report) +
    '<p>Filtered by transaction, pickup, service start or vehicle creation date.</p>' +
    rows
  );
}
function graph() {
  let length =
      period.length === 4
        ? 12
        : new Date(+period.slice(0, 4), +period.slice(5), 0).getDate(),
    labels = Array.from({ length }, (_, i) => String(i + 1).padStart(2, '0'));
  const style = getComputedStyle(document.body),
    ink = style.getPropertyValue('--ink').trim(),
    paper = style.getPropertyValue('--paper').trim();
  const pat = document.createElement('canvas');
  pat.width = pat.height = 7;
  const ctx = pat.getContext('2d');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 7, 7);
  ctx.strokeStyle = ink;
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.lineTo(7, 0);
  ctx.stroke();
  chart = new Chart($('canvas'), {
    type: 'bar',
    data: {
      labels,
      datasets: totals(period).map(([label], i) => ({
        label,
        backgroundColor: [ink, ctx.createPattern(pat, 'repeat'), paper][i],
        borderColor: ink,
        borderWidth: 1.6,
        hoverBackgroundColor: ink,
        hoverBorderColor: ink,
        data: labels.map((d) => totals(period + '-' + d)[i][2]),
      })),
    },
    options: {
      maintainAspectRatio: false,
      animation: false,
      color: ink,
      scales: {
        x: {
          ticks: { color: ink },
          grid: { display: false },
          border: { color: ink },
        },
        y: {
          ticks: { color: ink },
          grid: { display: false },
          border: { color: ink },
        },
      },
      plugins: {
        legend: { labels: { color: ink } },
        tooltip: {
          backgroundColor: ink,
          titleColor: paper,
          bodyColor: paper,
          displayColors: false,
        },
      },
    },
  });
}

function listing() {
  const map = {
    bookings: [
      office ? 'Bookings' : 'My bookings',
      office ? btn('+ New booking', 'new') : link('Find a car', 'home'),
      ['Pending', 'Confirmed', 'Active', 'Returned', 'Cancelled'],
    ],
    fleet: ['Vehicles', boss ? btn('+ Add vehicle', 'vehicle') : '', kinds],
    people: ['Customers', btn('+ Add customer', 'customer')],
    payments: ['Payments', link('Choose a booking →', 'bookings')],
    expenses: ['Expenses', btn('+ Add expense', 'expense')],
    service: ['Maintenance', btn('+ Schedule work', 'service')],
    team: [
      'Staff accounts',
      (demo ? '' : btn('Invite employee', 'invite')) +
        btn('Grant staff access', 'access', 'soft'),
    ],
  };
  let [t, b, f] = map[page];
  return (
    bar(t, b) +
    `<div class="tools"><input aria-label="Search records" id="query" type="search" placeholder="Search records" value="${esc(q)}">${f ? select('filter', 'Filter', [['', 'All'], ...f], filter) : ''}</div><section id="results">${records()}</section>`
  );
}
function records() {
  switch (page) {
    case 'bookings':
      return tripTable(
        trips.filter(
          (t) =>
            (!filter || filter === t.state) &&
            matches(
              'VR-' + t.id,
              t.a,
              t.z,
              t.state,
              person(t.cid).name,
              vehicle(t.vid),
            ),
        ),
      );
    case 'fleet':
      return table(
        'Vehicle|Class|Rate|Status|',
        cars
          .filter(
            (c) =>
              (!filter || filter === c.kind) &&
              matches(vehicle(c.id), c.id, status(c)),
          )
          .map((c) => [
            vehicle(c.id),
            c.kind,
            rs(c.rate),
            badge(status(c)),
            btn('Details', 'car:' + c.id),
          ]),
      );
    case 'people':
      return table(
        'Customer|Mobile|Licence|',
        people
          .filter((c) => matches(c.id, c.name, c.phone))
          .map((c) => [
            c.id + ' · ' + esc(c.name),
            c.phone,
            esc(c.licence),
            btn('History', 'history:' + c.id),
          ]),
      );
    case 'service':
      return maintenanceTable(
        work.filter((m) =>
          matches(m.kind, m.provider, m.a, vehicle(m.vid), m.state),
        ),
      );
    case 'payments':
      return receipts(
        money.filter((m) =>
          matches(
            m.day,
            m.id,
            m.reference,
            m.kind,
            'VR-' + m.bid,
            vehicle(find(trips, m.bid).vid),
          ),
        ),
      );
    case 'expenses':
      return expenseList(
        costs.filter((e) => matches(e.kind, e.notes, e.day, vehicle(e.vid))),
      );
    case 'team':
      return (
        table(
          'Email|Role|State|',
          users
            .filter((u) => matches(u.email))
            .map((u) => [
              esc(u.email),
              u.access,
              u.active ? 'Active' : 'Inactive',
              u.access === 'Owner' ? '—' : btn('Manage', 'access:' + u.id),
            ]),
        ) +
        bar('Recent activity') +
        table(
          'When|By|Action|Record',
          log.map((l) => [
            fmt(l.at),
            esc(find(users, l.actor)?.email),
            esc(l.action),
            esc(l.record),
          ]),
        )
      );
  }
}
function render() {
  chart?.destroy();
  page = location.hash.slice(1) || 'home';
  nav();
  let html;
  if (page === 'home') html = home();
  else if (page === 'help')
    html =
      bar('How it works') +
      '<article><h3>1. Find your car</h3><p>Choose Lahore pickup and return times. Each started 24 hours counts as a day.</p><h3>2. Request your dates</h3><p>Sign in and save your mobile, CNIC and driving licence. Check My bookings for office confirmation before travelling.</p><h3>3. Collect and return</h3><p>Agree on terms with staff. Check mileage and fuel together. Pay at the office and print your receipt. Your refundable deposit is separate from rent.</p>' +
      link('Browse cars →', 'home') +
      '</article>';
  else if (!me) html = bar('Sign in to continue') + btn('Sign in', 'login');
  else if (
    page === 'bookings' ||
    (office &&
      ['fleet', 'people', 'service', 'expenses', 'payments'].includes(page)) ||
    (boss && page === 'team')
  )
    html = listing();
  else if (office && page === 'dashboard') html = dashboard();
  else if (boss && page === 'reports') html = reports();
  else html = bar('Page unavailable') + link('Return home', 'home');
  main.innerHTML =
    (page === 'home' ? html : '<div class="wrap desk">' + html + '</div>') +
    `${demo ? btn('All screens', 'overview', 'soft mobile-overview') : ''}<footer>VehicleRent　 /　 Lahore · PKT　${demo ? btn('Prototype · Switch role', 'login', 'soft') : btn('Refresh', 'refresh', 'soft')}</footer>`;
  document.title = 'VehicleRent · ' + page;
  icons();
  countCars();
  if ($('canvas')) graph();
}
function login(register = false) {
  modal(
    register ? 'Create account' : 'Sign in',
    (demo
      ? '<p>Prototype only. Use fictional details.</p><div class="actions">' +
        ['Customer', 'Staff', 'Owner']
          .map((r) => btn(r, 'role:' + r.toLowerCase()))
          .join('') +
        '</div>'
      : '') +
      form(
        register ? 'register' : 'login',
        field('email', 'Email', '', 'email') +
          (demo
            ? ''
            : field('password', 'Password', '', 'password', 'minlength=8')),
        register ? 'Create account' : 'Sign in',
      ) +
      btn(
        register ? 'Already registered? Sign in' : 'Create account',
        register ? 'login' : 'register',
        'soft',
      ) +
      (!demo && !register ? btn('Forgot password', 'forgot', 'soft') : ''),
  );
}
const num = (n, t, v = '') => field(n, t, v, 'number');
function customer(c = {}) {
  modal(
    'Customer details',
    form(
      'customer',
      field('name', 'Full name', c.name) +
        field(
          'phone',
          'Mobile · 03XXXXXXXXX',
          c.phone,
          'tel',
          'pattern="03[0-9]{9}"',
        ) +
        field(
          'cnic',
          'CNIC · 13 digits',
          c.cnic,
          'text',
          'pattern="[0-9]{13}" inputmode=numeric',
        ) +
        field('licence', 'Driving licence', c.licence),
      'Save details',
      c.id,
    ),
  );
}
function vehicleForm(c = {}) {
  modal(
    c.id ? 'Edit vehicle' : 'Add vehicle',
    form(
      'vehicle',
      field(
        'plate',
        'Registration · LEA-1234',
        c.plate,
        'text',
        'pattern="[A-Za-z]{2,4}-[0-9]{1,4}"',
      ) +
        field('make', 'Make', c.make) +
        field('model', 'Model', c.model) +
        select('kind', 'Type', kinds, c.kind) +
        select('gear', 'Transmission', ['Auto', 'Manual'], c.gear) +
        num('seats', 'Seats', c.seats || 5) +
        num('rate', 'Daily rent', c.rate) +
        num('deposit', 'Deposit', c.deposit) +
        num('km', 'Odometer (km)', c.km || 0) +
        (c.id
          ? select(
              'enabled',
              'Fleet status',
              [
                ['true', 'Enabled'],
                ['false', 'Unavailable'],
              ],
              c.enabled,
            )
          : ''),
      'Save vehicle',
      c.id,
    ),
  );
}
dialog.addEventListener('cancel', () => { selection = null; });
async function auth(op, p) {
  let message = await account(op, p);
  if (message) {
    modal('Account', esc(message));
    return;
  }
  dialog.close();
  selection = op === 'logout' ? null : selection;
  await refresh();
  render();
  if (op === 'logout') go('home');
  else if (office) go('dashboard');
  else if (!people.length) customer();
  else if (selection) booking(selection);
  else go('bookings');
}
async function click([op, id]) {
  let t = find(trips, id),
    c = car(id),
    m = find(money, id),
    w = find(work, id),
    x = person(id);
  switch (op) {
    case 'close':
      selection = null;
      return dialog.close();
    case 'overview':
      if (!demo) return;
      return modal(
        'All screens',
        '<p>Choose a view to enter the matching sample role. Use Open on a booking for its agreement, payment and inspection forms.</p><div class="views">' +
          Object.entries({
            home: 'Find a car',
            help: 'How it works',
            bookings: 'My bookings',
            dashboard: 'Dashboard',
            queue: 'Office bookings',
            fleet: 'Vehicles',
            people: 'Customers',
            service: 'Maintenance',
            payments: 'Payments',
            expenses: 'Expenses',
            reports: 'Reports',
            team: 'Accounts',
          })
            .map(([r, t]) => btn(t + ic('arrow-up-right'), 'view:' + r, 'soft'))
            .join('') +
          '</div>',
      );
    case 'view':
      if (!demo) return;
      selection = null;
      await account('login', {
        email:
          (['bookings', 'home', 'help'].includes(id)
            ? 'customer'
            : ['reports', 'team', 'fleet'].includes(id)
              ? 'owner'
              : 'staff') + '@example.test',
      });
      await refresh();
      return go(id === 'queue' ? 'bookings' : id);
    case 'menu':
      return $('nav').classList.toggle('open');
    case 'theme':
      document.body.className = document.body.className ? '' : 'dark';
      localStorage.setItem('vr.theme', document.body.className);
      nav();
      if ($('canvas')) {
        chart?.destroy();
        graph();
      }
      return icons();
    case 'print':
      return window.print();
    case 'refresh':
      await refresh();
      return render();
    case 'account':
      return modal(
        me.access,
        `<p>${esc(me.email)}</p>${office ? btn('Dashboard', 'desk') : btn('Edit profile', 'customer:' + (people[0]?.id || ''))}${btn('Sign out', 'logout', 'soft')}`,
      );
    case 'desk':
      return go('dashboard');
    case 'login':
    case 'register':
      return login(op === 'register');
    case 'invite':
      return modal(
        'Invite employee',
        form(
          'invite',
          field('email', 'Employee email', '', 'email'),
          'Send invitation',
        ),
      );
    case 'forgot':
      return modal(
        'Password recovery',
        form(
          'forgot',
          field('email', 'Email', '', 'email'),
          'Send reset email',
        ),
      );
    case 'role':
      if (id !== 'customer') selection = null;
      return auth('login', { email: id + '@example.test' });
    case 'logout':
      return auth('logout', {});
    case 'pick':
      selection = id;
      return modal(
        name(c),
        art(c) +
          `<p>${esc(c.gear)} · ${c.seats} seats · ${c.kind}</p><div class="summary">${fmt(a)} → ${fmt(z)}<br>${rs(c.rate)} × ${Math.ceil((Date.parse(z + 'Z') - Date.parse(a + 'Z')) / 86400000)} day(s) · <b>${rs(c.rate * Math.ceil((Date.parse(z + 'Z') - Date.parse(a + 'Z')) / 86400000))}</b><br>Refundable deposit · ${rs(c.deposit)}</div>` +
          btn(
            me ? 'Request booking' : 'Sign in to request',
            me ? 'new:' + id : 'login',
          ),
      );
    case 'new':
      if (!office && !people.length) return customer();
      return booking(id);
    case 'edit':
      return booking(t.vid, t);
    case 'customer':
      return customer(x);
    case 'vehicle':
      return vehicleForm(c);
    case 'car':
      return modal(
        vehicle(id),
        art(c) +
          `<p>${c.kind} · ${esc(c.gear)} · ${c.seats} seats · ${c.km} km</p><p>${rs(c.rate)} / day · Deposit ${rs(c.deposit)}</p>` +
          (boss
            ? btn('Edit', 'vehicle:' + id) +
              btn('Delete unused', 'delete:' + id, 'soft')
            : '') +
          bar('Service history') +
          maintenanceTable(work.filter((y) => y.vid == id)) +
          bar('Bookings') +
          tripTable(trips.filter((y) => y.vid == id)),
      );
    case 'history':
      return modal(
        esc(x.name),
        esc(x.phone) +
          ' · ' +
          esc(x.cnic) +
          ' ' +
          btn('Edit', 'customer:' + id) +
          tripTable(trips.filter((y) => y.cid == id)),
      );
    case 'detail':
      return detail(t);
    case 'agree':
      return modal(
        'Rental agreement',
        `<p>VR-${id} · ${vehicle(t.vid)} · ${esc(person(t.cid).name)}<br>${fmt(t.a)} → ${fmt(t.z)} · ${rs(t.rate)}/day</p>` +
          form(
            op,
            field('terms', 'Payment and rental terms'),
            'Create agreement',
            id,
          ),
      );
    case 'out':
    case 'back':
      return modal(
        op === 'out' ? 'Hand over vehicle' : 'Return vehicle',
        `<p>Agreed · ${fmt(t.a)} → ${fmt(t.z)}</p>` +
          form(
            op,
            field('a', 'Actual time', date(), 'datetime-local') +
              num('km', 'Odometer (km)', car(t.vid).km) +
              field('fuel', 'Fuel (%)', 100, 'number', 'max=100') +
              field('notes', 'Condition') +
              (op === 'back'
                ? num('extra', 'Extra charges', 0) +
                  field('reason', 'Reason if charged', '', 'text', 'optional')
                : ''),
            'Save inspection',
            id,
          ),
      );
    case 'pay':
      return modal(
        'Record payment',
        `<p>Due ${rs(t.balance)} · Deposit held ${rs(t.held)} / ${rs(t.deposit)}</p>` +
          form(
            op,
            select('kind', 'Type', ['Rent', 'Deposit', 'Refund']) +
              num('amount', 'Amount') +
              select('method', 'Method', [
                'Cash',
                'Bank transfer',
                'Card terminal',
              ]) +
              field(
                'reference',
                'Reference (optional)',
                '',
                'text',
                'optional',
              ) +
              field('day', 'Received', today(), 'date'),
            'Record payment',
            id,
          ),
      );
    case 'receipt': {
      let b = find(trips, m.bid);
      return modal(
        'Receipt R-' + id,
        `<h3>VehicleRent · ${rs(m.amount)}</h3><p>${esc(person(b.cid).name)} · VR-${m.bid}<br>${m.day} · ${m.kind} · ${esc(m.method)} ${esc(m.reference)}</p><p>Rent paid to date · ${rs(b.paid)}<br>Current balance · ${rs(b.balance)}<br>Deposit held · ${rs(b.held)}</p>` +
          printBtn,
      );
    }
    case 'test':
      return modal(
        'Test checkout',
        `<p>Balance · ${rs(t.balance)}</p><p>No money moves. Both outcomes leave your balance unchanged. Pay at the office.</p>` +
          btn('Simulate approval', 'approved') +
          btn('Simulate decline', 'declined', 'soft'),
      );
    case 'approved':
    case 'declined':
      return modal(
        'Test ' + op,
        '<p>Simulation only. No payment was posted.</p>',
      );
    case 'expense':
      return modal(
        'Add expense',
        form(
          op,
          select('vid', 'Vehicle', [['', 'General'], ...vopts()]) +
            field('kind', 'Category') +
            field('notes', 'Description') +
            num('amount', 'Cost') +
            field('day', 'Date', today(), 'date'),
        ),
      );
    case 'service':
      return modal(
        'Schedule maintenance',
        form(
          op,
          select('vid', 'Vehicle', vopts()) +
            field('kind', 'Work type') +
            field('provider', 'Provider') +
            field('notes', 'Description') +
            field('a', 'Starts', date(), 'datetime-local') +
            field('z', 'Expected end', date(1), 'datetime-local') +
            num('amount', 'Estimated cost', 0),
        ),
      );
    case 'finish':
      return modal(
        'Complete service',
        form(
          op,
          field('notes', 'Work completed') +
            num('amount', 'Actual cost', w.cost),
          'Finish and post cost',
          id,
        ),
      );
    case 'access': {
      let y = find(users, id);
      return modal(
        'Manage access',
        '<p>Use an account that has verified its email and signed in once.</p>' +
          form(
            op,
            field('email', 'Registered email', y?.email, 'email') +
              select('access', 'Role', ['Staff', 'Customer'], y?.access) +
              select(
                'active',
                'Status',
                [
                  ['true', 'Active'],
                  ['false', 'Disabled'],
                ],
                y?.active,
              ),
            'Update access',
          ),
      );
    }
    case 'confirm':
    case 'delete':
    case 'cancel':
    case 'start':
      return modal(
        'Please confirm',
        form(
          op,
          '<p>' +
            {
              confirm: 'Reserve this vehicle?',
              cancel: 'Cancel this booking?',
              delete: 'Permanently remove this unused vehicle?',
              start: 'Block the vehicle until work is complete?',
            }[op] +
            '</p>',
          'Continue',
          id,
        ),
      );
  }
}
async function submit(f) {
  let p = Object.fromEntries(new FormData(f)),
    { op, id } = f.dataset;
  if (id) p.id = id;
  for (let k in p) if (k !== 'password') p[k] = p[k].trim();
  if (['login', 'register', 'forgot', 'reset', 'invite'].includes(op))
    return auth(op, p);
  if (op === 'period') {
    if (!/^[1-9][0-9]{3}$/.test(p.year))
      throw Error('Enter a four-digit year.');
    period = p.year + (p.month ? '-' + p.month : '');
    report = p.report;
    return render();
  }
  if (op === 'search') {
    if (p.a < date() || p.a >= p.z)
      throw Error('Choose a future pickup before return.');
    const old = [a, z];
    a = p.a;
    z = p.z;
    try {
      await refresh();
    } catch (e) {
      [a, z] = old;
      throw e;
    }
    type = p.type;
    q = '';
    render();
    $('.search').scrollIntoView();
    return;
  }
  if (p.vid === '') delete p.vid;
  if (
    ['access', 'pay', 'finish', 'back'].includes(op) &&
    !confirm('Save these details?')
  )
    return;
  p.token = f.dataset.token ??= crypto.randomUUID();
  let key = await rpc(op, p);
  dialog.close();
  await refresh();
  render();
  toast('Saved successfully');
  if (['book', 'confirm', 'edit', 'agree', 'out', 'back', 'pay'].includes(op)) {
    selection = null;
    detail(find(trips, key));
  }
  if (op === 'customer' && selection && !office) booking(selection);
}
function problem(e) {
  let s = e.message || 'Unable to connect. Please retry.';
  if (/verify your email/i.test(s)) {
    account('logout', {});
    me = null;
    office = boss = false;
    dialog.close();
    main.innerHTML = bar('Access restricted') + btn('Sign in', 'login');
    nav();
  }
  let out = $('dialog[open] output') || $('main output');
  if (out) out.textContent = s;
  else toast(s);
}
document.onclick = async (e) => {
  let b = e.target.closest('[data-act]');
  if (!b || busy) return;
  try {
    await click(b.dataset.act.split(':'));
  } catch (err) {
    problem(err);
  }
};
document.onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  busy = true;
  let f = e.target;
  f.querySelector('output').textContent = 'Working…';
  try {
    await submit(f);
    f.querySelector('output').textContent = '';
  } catch (err) {
    problem(err);
  } finally {
    busy = false;
  }
};
document.oninput = (e) => {
  if (e.target.id === 'query' || e.target.name === 'filter') {
    if (e.target.id === 'query') q = e.target.value;
    else filter = e.target.value;
    $('#results').innerHTML = page === 'home' ? catalog() : records();
    if (page === 'home') {
      countCars();
    }
    icons();
  } else estimate();
};
window.onhashchange = () => {
  q = filter = '';
  dialog.close();
  render();
  scrollTo(0, 0);
  refresh()
    .then(() => {
      if (
        !dialog.open &&
        !q &&
        !busy &&
        !document.activeElement.closest('form')
      )
        render();
    })
    .catch(problem);
};
document.body.className =
  localStorage.getItem('vr.theme') === 'dark' ? 'dark' : '';
try {
  let recovery = await init();
  await refresh();
  render();
  if (recovery)
    modal(
      'Set password',
      form(
        'reset',
        field('password', 'New password', '', 'password', 'minlength=8'),
        'Update password',
      ),
    );
} catch (e) {
  main.innerHTML =
    '<div class="wrap"><h2>Unable to load VehicleRent</h2><p>' +
    esc(e.message) +
    '</p><a href="">Retry</a></div>';
  problem(e);
}
