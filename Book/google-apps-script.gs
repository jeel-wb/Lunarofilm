/**
 * LUNARO FILMS — FREE Google Calendar + Sheet + Email + Double-Booking Backend
 * --------------------------------------------------------------------------
 * Setup (2 minutes, 100% Free):
 * 1. Open Google Sheets (sheets.google.com) -> Create a new Sheet named "Lunaro Films Bookings".
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any code inside Code.gs and paste THIS ENTIRE FILE.
 * 4. Change STUDIO_EMAIL below to your client's exact Gmail ID.
 * 5. Click Deploy -> New deployment -> Select "Web app"
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 6. Authorize permissions (Calendar + Gmail + Sheets) -> Copy the Web App URL.
 * 7. Paste that Web App URL into Book/booking-config.js -> APPS_SCRIPT_URL.
 */

const STUDIO_EMAIL = 'jeelsuthar1007@gmail.com'; // <-- Change to client's email ID
const STUDIO_NAME  = 'Lunaro Films';
const CALENDAR_ID  = 'primary'; // Use 'primary' or a dedicated Calendar ID
const SHEET_NAME   = 'Bookings';

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow([
      'Booking ID', 'Status', 'Event Date', 'Event Time',
      'Client Name', 'Client Email', 'Primary Phone', 'Alt Phone',
      'Service', 'Venue / City', 'Notes', 'Calendar Event ID', 'Created At'
    ]);
  }
  return sh;
}

function getDateStatus_(dateStr) {
  const sh = getSheet_();
  const rows = sh.getDataRange().getValues();
  let hasPending = false;
  for (let i = 1; i < rows.length; i++) {
    const status = String(rows[i][1] || '').toUpperCase();
    const rowDate = normalizeDate_(rows[i][2]);
    if (rowDate === dateStr) {
      if (status === 'CONFIRMED') return 'CONFIRMED';
      if (status === 'PENDING') hasPending = true;
    }
  }
  return hasPending ? 'PENDING' : 'AVAILABLE';
}

function normalizeDate_(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(val).slice(0, 10);
}

function buildEventDates_(dateStr, timeStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = (timeStr || '10:00').split(':').map(Number);
  const start = new Date(y, m - 1, d, hh || 10, mm || 0, 0);
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  return { start, end };
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function htmlOut_(title, badge, color, message) {
  const html = `
  <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title} - ${STUDIO_NAME}</title></head>
  <body style="margin:0;background:#fdfcf8;font-family:Arial,sans-serif;color:#1a1612;display:grid;place-items:center;min-height:100vh;padding:24px;">
    <div style="max-width:520px;width:100%;background:#fff;border:1px solid #d2b48c;border-radius:14px;padding:36px 28px;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,.08);">
      <div style="display:inline-block;padding:6px 14px;border-radius:999px;background:${color}22;color:${color};font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;">${badge}</div>
      <h1 style="margin:16px 0 10px;font-family:Georgia,serif;font-size:28px;font-weight:600;">${title}</h1>
      <p style="margin:0;color:#4a4a4a;font-size:15px;line-height:1.6;">${message}</p>
    </div>
  </body></html>`;
  return HtmlService.createHtmlOutput(html).setTitle(title);
}

function doGet(e) {
  const p = e.parameter || {};
  const action = (p.action || '').toLowerCase();

  if (action === 'check' && p.date) {
    return jsonOut_({ date: p.date, status: getDateStatus_(p.date) });
  }

  // Studio 1-click Approve or Decline from email
  if ((action === 'confirm' || action === 'decline') && p.id) {
    return handleApproval_(p.id, action === 'confirm' ? 'CONFIRMED' : 'DECLINED');
  }

  return jsonOut_({ ok: true, service: STUDIO_NAME + ' Booking API' });
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    const dateStr = String(data.date || '').trim();
    const timeStr = String(data.time || '10:00').trim();
    const name = String(data.name || '').trim();
    const email = String(data.email || '').trim();
    const mobile = String(data.mobile || '').trim();
    const altMobile = String(data.altMobile || '').trim();
    const service = String(data.service || 'Session').trim();
    const venue = String(data.venue || '').trim();
    const description = String(data.description || '').trim();

    if (!name || !email || !mobile || !dateStr) {
      return jsonOut_({ ok: false, error: 'INVALID_DATA', message: 'Missing required fields.' });
    }

    // Double-booking lock check!
    const existingStatus = getDateStatus_(dateStr);
    if (existingStatus === 'CONFIRMED') {
      return jsonOut_({ ok: false, status: 'CONFIRMED', error: 'DATE_ALREADY_BOOKED' });
    }

    const bookingId = data.id || ('LF-' + dateStr.replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase());
    const cal = CalendarApp.getCalendarById(CALENDAR_ID);
    const { start, end } = buildEventDates_(dateStr, timeStr);

    const calEvent = cal.createEvent(
      `[PENDING] ${service} — ${name}`,
      start,
      end,
      {
        location: venue || 'Ahmedabad, Gujarat',
        description: `Booking ID: ${bookingId}\nStatus: PENDING\nClient: ${name}\nEmail: ${email}\nPhone: ${mobile}\nAlt: ${altMobile}\nService: ${service}\nVenue: ${venue}\nNotes: ${description}`
      }
    );
    calEvent.setColor(CalendarApp.EventColor.YELLOW);

    const sh = getSheet_();
    sh.appendRow([
      bookingId, 'PENDING', dateStr, timeStr,
      name, email, mobile, altMobile,
      service, venue, description, calEvent.getId(), new Date()
    ]);

    const baseUrl = ScriptApp.getService().getUrl();
    const confirmUrl = `${baseUrl}?action=confirm&id=${encodeURIComponent(bookingId)}`;
    const declineUrl = `${baseUrl}?action=decline&id=${encodeURIComponent(bookingId)}`;

    // 1. Email to Studio/Client with 1-click Confirm / Decline
    MailApp.sendEmail({
      to: STUDIO_EMAIL,
      subject: `[PENDING] New Booking: ${service} — ${name} (${dateStr})`,
      htmlBody: `
        <div style="font-family:Arial,sans-serif;max-width:580px;margin:auto;border:1px solid #d2b48c;border-radius:12px;padding:24px;background:#fdfcf8;color:#1a1612;">
          <h2 style="font-family:Georgia,serif;margin:0 0 8px;">New Pending Booking Request</h2>
          <p style="margin:0 0 16px;color:#5a4d3f;">Booking ID: <strong>${bookingId}</strong>${existingStatus === 'PENDING' ? ' <span style="color:#a66c1a;">(Note: another pending request exists for this date)</span>' : ''}</p>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:6px 0;color:#7b6d5e;">Client Name</td><td><strong>${name}</strong></td></tr>
            <tr><td style="padding:6px 0;color:#7b6d5e;">Email</td><td>${email}</td></tr>
            <tr><td style="padding:6px 0;color:#7b6d5e;">Mobile</td><td>${mobile}${altMobile ? ' / ' + altMobile : ''}</td></tr>
            <tr><td style="padding:6px 0;color:#7b6d5e;">Event Date</td><td><strong>${dateStr} at ${timeStr}</strong></td></tr>
            <tr><td style="padding:6px 0;color:#7b6d5e;">Service</td><td>${service}</td></tr>
            <tr><td style="padding:6px 0;color:#7b6d5e;">Venue</td><td>${venue || '—'}</td></tr>
            <tr><td style="padding:6px 0;color:#7b6d5e;">Notes</td><td>${description || '—'}</td></tr>
          </table>
          <div style="margin-top:24px;display:flex;gap:12px;">
            <a href="${confirmUrl}" style="background:#4d7a42;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:700;font-size:13px;">Confirm Booking</a>
            <a href="${declineUrl}" style="background:#a43b2f;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:700;font-size:13px;">Decline Request</a>
          </div>
          <p style="margin-top:16px;font-size:12px;color:#7b6d5e;">This request has been added to your Google Calendar as <strong>[PENDING]</strong>. Once you click Confirm, the date is locked from future bookings.</p>
        </div>`
    });

    // 2. Pending confirmation email to the Customer
    MailApp.sendEmail({
      to: email,
      subject: `Booking Request Received (Pending) — ${STUDIO_NAME} [${bookingId}]`,
      htmlBody: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #d2b48c;border-radius:12px;padding:24px;background:#fdfcf8;color:#1a1612;">
          <h2 style="font-family:Georgia,serif;margin:0 0 8px;">Thank you, ${name}!</h2>
          <p style="margin:0 0 14px;color:#4a4a4a;">Your booking request for <strong>${service}</strong> on <strong>${dateStr} at ${timeStr}</strong> is currently <strong>PENDING</strong> review.</p>
          <p style="margin:0 0 14px;color:#4a4a4a;">Booking Reference ID: <strong>${bookingId}</strong></p>
          <p style="margin:0;color:#7b6d5e;font-size:13px;">Our team will confirm your date shortly via email and phone. For urgent updates, contact +91 95581 20427.</p>
        </div>`
    });

    return jsonOut_({ ok: true, id: bookingId, status: 'PENDING' });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function handleApproval_(bookingId, newStatus) {
  const sh = getSheet_();
  const rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === bookingId) {
      const dateStr = normalizeDate_(rows[i][2]);
      const timeStr = String(rows[i][3] || '');
      const name = String(rows[i][4] || '');
      const email = String(rows[i][5] || '');
      const service = String(rows[i][8] || '');
      const calEventId = String(rows[i][11] || '');

      sh.getRange(i + 1, 2).setValue(newStatus);

      // Update Google Calendar event title & color
      if (calEventId) {
        try {
          const ev = CalendarApp.getCalendarById(CALENDAR_ID).getEventById(calEventId);
          if (ev) {
            if (newStatus === 'CONFIRMED') {
              ev.setTitle(`[CONFIRMED] ${service} — ${name}`);
              ev.setColor(CalendarApp.EventColor.GREEN);
            } else {
              ev.deleteEvent();
            }
          }
        } catch (_) {}
      }

      if (email) {
        const isOk = newStatus === 'CONFIRMED';
        MailApp.sendEmail({
          to: email,
          subject: `${isOk ? 'Booking Confirmed!' : 'Date Update'} — ${STUDIO_NAME} [${bookingId}]`,
          htmlBody: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #d2b48c;border-radius:12px;padding:24px;background:#fdfcf8;color:#1a1612;">
            <h2 style="font-family:Georgia,serif;">${isOk ? 'Your booking is confirmed!' : 'Update on your booking request'}</h2>
            <p>${isOk
              ? `We are excited to confirm <strong>${service}</strong> on <strong>${dateStr} at ${timeStr}</strong> (ID: <strong>${bookingId}</strong>). This date is now officially reserved for you.`
              : `Unfortunately, we are unable to confirm <strong>${dateStr}</strong> for <strong>${service}</strong> (ID: <strong>${bookingId}</strong>). Please call us on +91 95581 20427 to pick another date.`
            }</p>
          </div>`
        });
      }

      return htmlOut_(
        newStatus === 'CONFIRMED' ? 'Booking Confirmed' : 'Booking Declined',
        newStatus,
        newStatus === 'CONFIRMED' ? '#4d7a42' : '#a43b2f',
        `${name} (${service} on ${dateStr}) has been marked <strong>${newStatus}</strong>. The Google Calendar and customer email have been updated automatically.`
      );
    }
  }
  return htmlOut_('Booking Not Found', 'ERROR', '#a43b2f', `No booking record found for ID ${bookingId}.`);
}
