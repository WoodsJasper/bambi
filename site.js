(() => {
  'use strict';
  const one = (s) => document.querySelector(s);
  const menu = one('.menu');
  const navigation = one('#navigation');
  const toggleMenu = (open) => {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    navigation.classList.toggle('open', open);
  };
  menu.onclick = () => {
    const opening = !navigation.classList.contains('open');
    toggleMenu(opening);
    if (opening) navigation.querySelector('a').focus({ preventScroll: true });
  };
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navigation.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.masthead')) toggleMenu(false);
  });

  // Rounded petals for the printed seal.
  const point = (radius, index) => {
    const angle = (2 * Math.PI * index) / 24;
    return [90 + radius * Math.cos(angle), 90 + radius * Math.sin(angle)]
      .map(n => n.toFixed(2)).join(' ');
  };
  let petals = 'M' + point(84, 0);
  for (let i = 0; i < 24; ++i)
    petals += ' Q' + point(96, i + 0.5) + ' ' + point(84, i + 1);
  one('.stamp').setAttribute('d', petals + 'Z');

  document.querySelectorAll('[data-price]').forEach(span => {
    const value = Number(span.dataset.price) * window.hourlyRate;
    span.textContent = '£' + value.toFixed(Number.isInteger(value) ? 0 : 2);
  });
  document.querySelectorAll('[data-book]').forEach(button => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.onclick = () => {
      const date = button.matches('.text-calendar') ? days.querySelector('button:enabled')?.dataset.day : '';
      window.openBooking(date);
    };
  });

  const uk = new Intl.DateTimeFormat('en-CA', {
    timeZone:'Europe/London', month:'2-digit', day:'2-digit', year:'numeric'
  });
  const format = opts => new Intl.DateTimeFormat('en-GB', { timeZone:'UTC', ...opts }).format;
  const weekday = format({weekday:'short'});
  const full = format({weekday:'long', day:'numeric', month:'long'});
  const short = format({day:'numeric',month:'short'});
  const time = hour => String(Math.floor(hour)).padStart(2,'0') + (hour % 1 ? ':30' : ':00');
  let offset = 0;
  const previous = one('.previous'), next = one('.next');
  const days = one('.days');
  function showWeek() {
    const fields = Object.fromEntries(uk.formatToParts(new Date()).map(part => [part.type, part.value]));
    const today = Date.UTC(+fields.year, +fields.month-1, +fields.day);
    const dates = Array.from({length:7}, (_, i) => new Date(today + (offset + i) * 86400000));
    const [first, last] = [dates[0], dates[6]];
    one('.week').textContent = (first.getUTCMonth() === last.getUTCMonth() ? first.getUTCDate() : short(first)) + ' – ' + short(last) + ' ' + last.getUTCFullYear();
    previous.disabled = offset === 0;
    next.disabled = offset >= 83;
    days.innerHTML = dates.map((date, i) => {
      const key = date.toISOString().slice(0, 10);
      const slots = window.getAvailability(key).map(([a,b]) => time(a) + '–' + time(b));
      return '<button class="day" data-day="' + key + '" aria-label="' + full(date) + ', ' + (slots.join(' or ') || 'Unavailable')
        + '" aria-haspopup="dialog" ' + (slots.length ? '' : 'disabled') + '><span class="weekday">'
        + (offset + i === 0 ? 'Today' : weekday(date)) + '</span><span class="date">' + date.getUTCDate()
        + '</span><span class="times">' + (slots.join('<br>') || 'Unavailable') + '</span></button>';
    }).join('');
  }
  previous.onclick = () => { offset = offset === 83 ? 77 : Math.max(0, offset-7); showWeek(); };
  next.onclick = () => { offset = Math.min(83, offset+7); showWeek(); };
  days.onclick = event => {
    const day = event.target.closest('[data-day]');
    if (day && !day.disabled) window.openBooking(day.dataset.day);
  };
  showWeek();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) showWeek(); });
  one('#booking').addEventListener('close', () => {
    const target = document.activeElement?.dataset?.day;
    showWeek();
    if (target) days.querySelector('[data-day="' + target + '"]')?.focus({preventScroll:true});
  });
})();
