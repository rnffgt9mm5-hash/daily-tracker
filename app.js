// A list (array) that holds all your activities
let activities = [];

// Find the parts of the page we need, by their id
const form = document.getElementById('activity-form');
const titleInput = document.getElementById('title');
const timeInput = document.getElementById('time');
const list = document.getElementById('list');

// Draw every activity on the page, earliest first
function showActivities() {
  list.innerHTML = '';
  activities.sort((a, b) => a.time.localeCompare(b.time));

  for (const activity of activities) {
    const li = document.createElement('li');

    const time = document.createElement('strong');
    time.textContent = activity.time;

    const title = document.createElement('span');
    title.textContent = activity.title;

       // A tick box for "done today"
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = activity.doneDate === todayKey();
    check.addEventListener('change', function () {
      activity.doneDate = check.checked ? todayKey() : null;
      save();
      showActivities();
    });
    if (check.checked) {
      li.classList.add('done');
    }

    // A delete button
    const del = document.createElement('button');
    del.textContent = 'Delete';
    del.className = 'delete';
    del.addEventListener('click', function () {
      activities = activities.filter(a => a.id !== activity.id);
      save();
      showActivities();
    });

    li.append(check, time, title, del);
    list.append(li);
  }
}

// When the form is sent, add a new activity
form.addEventListener('submit', function (event) {
  event.preventDefault(); // stop the page from reloading
  activities.push({
    id: Date.now(),
    title: titleInput.value,
    time: timeInput.value,
    doneDate: null
  });
  form.reset();
  save();
  showActivities();
});
// Save the list into the browser's storage
function save() {
  localStorage.setItem('activities', JSON.stringify(activities));
}

// Load the list back when the page opens
function load() {
  const saved = localStorage.getItem('activities');
  if (saved) {
    activities = JSON.parse(saved);
  }
}
// Today's date as text, e.g. "2026-12-4"
function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
// "06:30" becomes 390 (minutes since midnight)
function minutesFromMidnight(hhmm) {
  const parts = hhmm.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function checkReminders() {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  document.getElementById('clock').textContent =
    'Now: ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  for (const activity of activities) {
    let minutesLeft = minutesFromMidnight(activity.time) - nowMinutes;
    if (minutesLeft < 0) {
      minutesLeft = minutesLeft + 24 * 60; // it's tomorrow
    }

    const twoHours = 2 * 60 * 60 * 1000; // in milliseconds
    const alreadyReminded = activity.remindedAt && Date.now() - activity.remindedAt < twoHours;
    const doneToday = activity.doneDate === todayKey();

    if (minutesLeft > 0 && minutesLeft <= 60 && !alreadyReminded && !doneToday) {
      activity.remindedAt = Date.now();
      save();
      remind(activity, minutesLeft);
    }
  }
}

// Show the reminder box
function remind(activity, minutesLeft) {
  const message = activity.title + ' starts at ' + activity.time + ' (in ' + minutesLeft + ' min)';

  const box = document.getElementById('alert-box');
  box.textContent = 'Reminder: ' + message + ' (tap to close)';
  box.hidden = false;
  box.onclick = function () {
    box.hidden = true;
  };
    showNotification('Reminder: ' + activity.title, message);
}
const notifyBtn = document.getElementById('notify-btn');

notifyBtn.addEventListener('click', async function () {
  if (!('Notification' in window)) {
    notifyBtn.textContent = 'Not supported here';
    return;
  }
  const answer = await Notification.requestPermission();
  notifyBtn.textContent = answer === 'granted' ? 'Notifications on' : 'Notifications blocked';
});

function showNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }
  try {
    new Notification(title, { body: body });
  } catch (error) {
    // Phones need the service worker from Step 10 to show notifications
    if (navigator.serviceWorker) {
      navigator.serviceWorker.ready.then(reg => reg.showNotification(title, { body: body }));
    }
  }
}
// 7 becomes "07"
function pad(n) {
  return String(n).padStart(2, '0');
}

// Calendar files need a \ before every , ; and \
function clean(text) {
  return text.replace(/[\\,;]/g, '\\$&');
}

function exportCalendar() {
  const d = new Date();
  const date = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//My Daily Tracker//EN'];

  for (const activity of activities) {
    const hhmm = activity.time.replace(':', '');
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + activity.id + '@my-daily-tracker',
      'DTSTAMP:' + date + 'T000000Z',
      'DTSTART:' + date + 'T' + hhmm + '00',
      'DURATION:PT30M',
      'RRULE:FREQ=DAILY',
      'SUMMARY:' + clean(activity.title),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + clean(activity.title) + ' in 1 hour',
      'TRIGGER:-PT1H',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');

  // Turn the text into a file and download it
  const file = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'my-activities.ics';
  link.click();
}

document.getElementById('export-btn').addEventListener('click', exportCalendar);
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}
// ===== Start the app =====
load();
showActivities();
// ===== Start the app =====
load();
showActivities();
checkReminders();
setInterval(checkReminders, 30000); // check every 30 seconds