(() => {
  'use strict';

  const hourlyRate = 13;
  window.hourlyRate = hourlyRate;
  const pounds = amount => '£' + amount.toFixed(Number.isInteger(amount) ? 0 : 2);
  const breakdown = hours => `${hours} ${hours === 1 ? 'hour' : 'hours'} × ${pounds(hourlyRate)}/hr`;

  // UTC dates here are calendar labels. Only the clock needs time zone conversion.
  const day = 86400000;
  const iso = date => date.toISOString().slice(0, 10);
  const monthStart = (date, offset = 0) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));
  const ukClock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const formatDate = options => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format;
  const longDate = formatDate({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = formatDate({ weekday: 'short', day: 'numeric', month: 'long' });
  const monthName = formatDate({ month: 'long', year: 'numeric' });
  const time = hour => String(Math.floor(hour)).padStart(2, '0') + (hour % 1 ? ':30' : ':00');

  function ukNow() {
    const parts = Object.fromEntries(ukClock.formatToParts(new Date()).map(p => [p.type, p.value]));
    return {
      today: Date.UTC(+parts.year, +parts.month - 1, +parts.day),
      next: +parts.hour + (+parts.minute < 30 ? 0.5 : 1)
    };
  }

  // Illustrative hours only, indexed Sunday to Saturday.
  const schedule = [
    [[10, 17]], [], [[16, 21]], [[16, 21.5]], [[16, 22]], [[16, 23]], [[9, 13], [17, 23]]
  ];

  function available(date, now) {
    const index = (date - now.today) / day;
    if (!Number.isInteger(index) || index < 0 || index >= 90) return [];
    return schedule[date.getUTCDay()]
      .map(([start, end]) => [index === 0 ? Math.max(start, now.next) : start, end])
      .filter(([start, end]) => start < end);
  }

  function lookup(dateString, now) {
    if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return [];
    const date = new Date(dateString);
    return Number.isFinite(+date) && iso(date) === dateString ? available(date, now) : [];
  }

  window.getAvailability = dateString => lookup(dateString, ukNow());

  const icon = path => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true"><path d="${path}"/></svg>`;

  function slotOptions(start, end) {
    let html = '';
    for (let hour = start; hour < end; hour += 0.5) {
      html += `<option value="${hour}">${time(hour)}</option>`;
    }
    return html;
  }

  window.openBooking = function (dateString = '') {
    const dialog = document.getElementById('booking');
    let now = ukNow();
    let selected = lookup(dateString, now).length ? new Date(dateString) : new Date(now.today);
    while (!available(selected, now).length) selected = new Date(+selected + day);
    let month = monthStart(selected);
    let start, end, children = '1';

    dialog.setAttribute('aria-labelledby', 'bk-title');
    dialog.setAttribute('aria-describedby', 'bk-info');
    dialog.innerHTML = `
      <div class="bk-panel">
        <div class="bk-head">
          <div><p class="bk-kicker"></p><h2 id="bk-title" tabindex="-1" autofocus></h2></div>
          <button type="button" class="bk-close" aria-label="Close booking">${icon('M6 6L18 18M18 6L6 18')}</button>
        </div>
        <p class="bk-note" id="bk-info"></p>
        <form autocomplete="off"></form>
      </div>`;
    const find = selector => dialog.querySelector(selector);
    const form = find('form');
    const title = find('h2');
    const close = () => dialog.close();
    find('.bk-close').onclick = close;
    dialog.onclick = event => {
      if (event.target === dialog) close();
    };
    dialog.onclose = () => {
      if (!dialog.open) {
        dialog.replaceChildren();
        dialog.onclick = dialog.onclose = null;
      }
    };

    function heading(kicker, text, note) {
      find('.bk-kicker').textContent = kicker;
      title.textContent = text;
      find('#bk-info').textContent = note;
      dialog.scrollTop = 0;
      if (dialog.open) title.focus();
    }

    function details() {
      heading('Step 1 of 2', 'Choose a time', 'Demo availability · All times are UK local time.');
      form.innerHTML = `
        <div class="bk-grid">
          <div class="bk-calendar">
            <div class="bk-month">
              <button type="button" class="bk-arrow" aria-label="Previous month">${icon('M15 6L9 12L15 18')}</button>
              <h3 aria-live="polite"></h3>
              <button type="button" class="bk-arrow" aria-label="Next month">${icon('M9 6L15 12L9 18')}</button>
            </div>
            <div class="bk-week" aria-hidden="true">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(d => `<span>${d}</span>`).join('')}</div>
            <div class="bk-days" role="group" aria-label="Available dates. Use the arrow keys to move between dates."></div>
            <p class="bk-hint">Greyed out dates are unavailable.</p>
          </div>
          <div class="bk-fields">
            <h3 aria-live="polite"></h3>
            <p class="bk-hint"></p>
            <div class="bk-times">
              <label>Start time<select id="bk-start"></select></label>
              <label>End time<select id="bk-end"></select></label>
            </div>
            <label>Children<select id="bk-children">
              <option>1</option><option>2</option><option>3</option><option>4</option><option>5+</option>
            </select></label>
            <div class="bk-total" aria-live="polite" aria-atomic="true"><span></span><strong></strong></div>
          </div>
        </div>
        <p class="bk-error" role="alert" hidden></p>
        <div class="bk-actions">
          <button type="button" class="bk-secondary">Cancel</button>
          <button class="bk-primary">Review booking</button>
        </div>`;

      find('.bk-secondary').onclick = close;
      find('#bk-children').value = children;
      const startField = find('#bk-start');
      const endField = find('#bk-end');
      const days = find('.bk-days');
      const [prev, next] = dialog.querySelectorAll('.bk-arrow');

      function updateTotal() {
        end = +endField.value;
        find('.bk-total span').textContent = breakdown(end - start);
        find('.bk-total strong').textContent = pounds((end - start) * hourlyRate);
      }

      function renderTimes() {
        const slots = available(selected, now);
        find('.bk-fields h3').textContent = shortDate(selected);
        find('.bk-fields .bk-hint').textContent = slots.map(([a, b]) => time(a) + '–' + time(b)).join(' or ');
        startField.innerHTML = slots.map(([a, b]) => slotOptions(a, b)).join('');
        if (start !== undefined) startField.value = String(start);
        function updateEnd(preferred) {
          start = +startField.value;
          const limit = slots.find(([a, b]) => a <= start && start < b)[1];
          endField.innerHTML = slotOptions(start + 0.5, limit + 0.5);
          endField.value = String(preferred > start && preferred <= limit ? preferred : Math.min(start + 2, limit));
          updateTotal();
        }
        updateEnd(end);
        startField.onchange = () => updateEnd();
        endField.onchange = updateTotal;
      }

      function renderMonth() {
        find('.bk-month h3').textContent = monthName(month);
        prev.disabled = +month <= now.today;
        next.disabled = +monthStart(month, 1) >= now.today + 90 * day;
        let html = '<span></span>'.repeat((month.getUTCDay() + 6) % 7);
        const limit = +monthStart(month, 1);
        for (let date = month; +date < limit; date = new Date(+date + day)) {
          const active = +date === +selected;
          const today = +date === now.today;
          html += `<button type="button" class="bk-day${active ? ' is-selected' : ''}${today ? ' is-today' : ''}"
            data-date="${iso(date)}" tabindex="-1" aria-label="${longDate(date)}" aria-pressed="${active}"
            ${today ? 'aria-current="date"' : ''} ${available(date, now).length ? '' : 'disabled'}>${date.getUTCDate()}</button>`;
        }
        days.innerHTML = html;
        const first = days.querySelector('.is-selected') || days.querySelector('button:enabled');
        if (first) first.tabIndex = 0;
      }
      prev.onclick = () => { month = monthStart(month, -1); renderMonth(); if (prev.disabled) next.focus(); };
      next.onclick = () => { month = monthStart(month, 1); renderMonth(); if (next.disabled) prev.focus(); };
      days.onkeydown = event => {
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
        if (!step) return;
        event.preventDefault();
        const buttons = [...days.querySelectorAll('button')];
        let index = buttons.indexOf(event.target) + step;
        while (buttons[index]?.disabled) index += step;
        if (buttons[index]) {
          event.target.tabIndex = -1;
          buttons[index].tabIndex = 0;
          buttons[index].focus();
        }
      };
      days.onclick = event => {
        const button = event.target.closest('button[data-date]');
        if (!button || button.disabled) return;
        selected = new Date(button.dataset.date);
        start = end = undefined;
        renderMonth();
        find('.is-selected').focus({ preventScroll: true });
        renderTimes();
      };
      renderMonth();
      renderTimes();
      form.onsubmit = event => {
        event.preventDefault();
        children = find('#bk-children').value;
        now = ukNow();
        if (!available(selected, now).some(([a, b]) => a <= start && end <= b)) {
          selected = new Date(now.today);
          while (!available(selected, now).length) selected = new Date(+selected + day);
          month = monthStart(selected);
          start = end = undefined;
          renderMonth();
          renderTimes();
          const error = find('.bk-error');
          error.hidden = false;
          error.textContent = 'That time has passed. Please check the new date and time.';
          startField.focus();
          return;
        }
        review();
      };
    }

    function review() {
      heading('Step 2 of 2', 'Review booking', 'This is a demo. No request will be sent or time reserved.');
      form.innerHTML = `
        <div class="bk-summary">
          <dl>
            <div><dt>Date</dt><dd>${longDate(selected)}</dd></div>
            <div><dt>Time (UK)</dt><dd>${time(start)}–${time(end)}</dd></div>
            <div><dt>Children</dt><dd>${children}</dd></div>
            <div><dt>Rate</dt><dd>${breakdown(end - start)}</dd></div>
            <div><dt>Total</dt><dd><strong>${pounds((end - start) * hourlyRate)}</strong></dd></div>
          </dl>
        </div>
        <div class="bk-actions">
          <button type="button" class="bk-secondary">Edit details</button>
          <button class="bk-primary">Prepare enquiry</button>
        </div>`;
      find('.bk-secondary').onclick = () => { month = monthStart(selected); details(); };
      form.onsubmit = event => {
        event.preventDefault();
        enquiry();
      };
    }

    function enquiry() {
      heading('Demo complete', 'Your enquiry is ready', 'Nothing has been sent or booked. Copy this message and send it on Facebook to check availability.');
      form.onsubmit = null;
      form.innerHTML = `
        <div class="bk-summary">
          <textarea aria-label="Facebook enquiry" rows="4" readonly></textarea>
          <p class="bk-hint" role="status"></p>
        </div>
        <div class="bk-actions">
          <button type="button" class="bk-secondary" id="bk-copy">Copy enquiry</button>
          <a class="bk-primary" href="https://www.facebook.com/profile.php?id=61591981316807"
             target="_blank" rel="noopener noreferrer" aria-label="Open Facebook in a new tab">Open Facebook</a>
          <button type="button" class="bk-secondary" id="bk-done">Done</button>
        </div>`;
      const text = find('textarea');
      const status = find('[role="status"]');
      const count = children === '1' ? '1 child' : children + ' children';
      text.value = `Hi! Are you available to babysit ${count} on ${longDate(selected)} from ${time(start)} to ${time(end)}? Thanks!`;
      find('#bk-copy').onclick = async () => {
        try {
          await navigator.clipboard.writeText(text.value);
          status.textContent = 'Enquiry copied. You can now paste it into a Facebook message.';
        } catch {
          text.focus();
          text.select();
          status.textContent = 'Please copy the selected text manually, then paste it into a Facebook message.';
        }
      };
      find('#bk-done').onclick = close;
    }
    details();
    if (!dialog.open) dialog.showModal();
  };
})();
