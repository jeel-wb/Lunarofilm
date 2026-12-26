(function (window) {
    'use strict';

    // === 1-LINE SETUP: Put your client's email ID & Google Apps Script URL here ===
    const CONFIG = {
        STUDIO_NAME: 'Lunaro Films',
        STUDIO_EMAIL: 'jeelsuthar1007@gmail.com',       // <-- Change to client's exact email ID
        STUDIO_WHATSAPP: '919558120427',
        // Deploy Book/google-apps-script.gs as a free Web App & paste its URL below
        // for live Google Calendar sync + cross-device double-booking lock + Approve/Decline emails:
        APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbxNqm7wDOnyDSlC_zrGws4SW8peDocjbEd8kfwdEThQLYNJtyYEcW2bIPPn9czMM1ILZQ/exec'
    };

    const STORAGE_KEY = 'lunaro_films_bookings_v1';

    function generateId(dateStr) {
        const cleanDate = (dateStr || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
        const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
        return 'LF-' + cleanDate + '-' + rand;
    }

    function readLocalBookings() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch (_) {
            return [];
        }
    }

    function saveLocalBooking(record) {
        const all = readLocalBookings().filter((b) => b.id !== record.id);
        all.unshift(record);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, 100)));
        } catch (_) {}
        try {
            sessionStorage.setItem('lunaro_last_booking', JSON.stringify(record));
        } catch (_) {}
    }

    function getLastBooking() {
        try {
            const params = new URLSearchParams(window.location.search);
            const id = params.get('id');
            if (id) {
                const match = readLocalBookings().find((b) => b.id === id);
                if (match) return match;
            }
            const raw = sessionStorage.getItem('lunaro_last_booking');
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return null;
    }

    function getQueryBooking() {
        const p = new URLSearchParams(window.location.search);
        const saved = getLastBooking() || {};
        return {
            id: p.get('id') || saved.id || '',
            status: (p.get('status') || saved.status || 'PENDING').toUpperCase(),
            name: p.get('name') || saved.name || '',
            email: p.get('email') || saved.email || '',
            mobile: p.get('mobile') || saved.mobile || '',
            altMobile: p.get('altMobile') || saved.altMobile || '',
            date: p.get('date') || saved.date || '',
            time: p.get('time') || saved.time || '',
            service: p.get('service') || saved.service || '',
            venue: p.get('venue') || saved.venue || '',
            description: p.get('description') || saved.description || ''
        };
    }

    function buildDateTimes(dateStr, timeStr) {
        const safeDate = (dateStr || '').trim();
        const safeTime = (timeStr || '10:00').trim();
        const parts = safeDate.split('-').map(Number);
        const tparts = safeTime.split(':').map(Number);
        if (parts.length !== 3) return null;
        const start = new Date(parts[0], parts[1] - 1, parts[2], tparts[0] || 10, tparts[1] || 0, 0);
        const end = new Date(start.getTime() + 4 * 60 * 60 * 1000); // Default 4-hour block
        const pad = (n) => String(n).padStart(2, '0');
        const fmt = (d) =>
            d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) +
            'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
        return { start, end, gcalDates: fmt(start) + '/' + fmt(end), startFmt: fmt(start), endFmt: fmt(end) };
    }

    function getGoogleCalendarUrl(b) {
        const dt = buildDateTimes(b.date, b.time);
        if (!dt) return 'https://calendar.google.com/';
        const title = `[${b.status || 'PENDING'}] ${b.service || 'Session'} — ${b.name || 'Client'} | ${CONFIG.STUDIO_NAME}`;
        const details = [
            'Booking ID: ' + (b.id || 'N/A'),
            'Status: ' + (b.status || 'PENDING'),
            'Client: ' + (b.name || ''),
            'Phone: ' + (b.mobile || ''),
            'Email: ' + (b.email || ''),
            b.venue ? 'Venue: ' + b.venue : '',
            b.description ? 'Notes: ' + b.description : ''
        ].filter(Boolean).join('\n');

        const url = new URL('https://calendar.google.com/calendar/render');
        url.searchParams.set('action', 'TEMPLATE');
        url.searchParams.set('text', title);
        url.searchParams.set('dates', dt.gcalDates);
        url.searchParams.set('details', details);
        if (b.venue) url.searchParams.set('location', b.venue);
        return url.toString();
    }

    function downloadICS(b) {
        const dt = buildDateTimes(b.date, b.time);
        if (!dt) return;
        const lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Lunaro Films//Booking//EN',
            'BEGIN:VEVENT',
            'UID:' + (b.id || Date.now()) + '@lunarofilms',
            'DTSTAMP:' + dt.startFmt + 'Z',
            'DTSTART:' + dt.startFmt,
            'DTEND:' + dt.endFmt,
            'SUMMARY:' + `[${b.status || 'PENDING'}] ${b.service || 'Session'} - ${b.name || 'Client'}`,
            'LOCATION:' + (b.venue || 'Ahmedabad, Gujarat').replace(/[\r\n,]/g, ' '),
            'DESCRIPTION:' + (`Booking ID: ${b.id || ''} | Phone: ${b.mobile || ''} | Status: ${b.status || 'PENDING'}`).replace(/[\r\n]/g, ' '),
            'END:VEVENT',
            'END:VCALENDAR'
        ];
        const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (b.id || 'lunaro-booking') + '.ics';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }

    function formatDisplayDate(dateStr) {
        if (!dateStr) return '—';
        const parts = dateStr.split('-').map(Number);
        if (parts.length !== 3) return dateStr;
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
    }

    function formatDisplayTime(timeStr) {
        if (!timeStr) return '—';
        const [h, m] = timeStr.split(':').map(Number);
        if (!Number.isFinite(h)) return timeStr;
        const ampm = h >= 12 ? 'PM' : 'AM';
        const hr = h % 12 || 12;
        return hr + ':' + String(m || 0).padStart(2, '0') + ' ' + ampm;
    }

    async function checkDateAvailability(dateStr) {
        if (!dateStr) return { status: 'AVAILABLE' };

        // 1. Live Google Apps Script check (shared across ALL devices!)
        if (CONFIG.APPS_SCRIPT_URL) {
            try {
                const res = await fetch(`${CONFIG.APPS_SCRIPT_URL}?action=check&date=${encodeURIComponent(dateStr)}`, { method: 'GET' });
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.status) return data;
                }
            } catch (_) {}
        }

        // 2. Local browser fallback check
        const matches = readLocalBookings().filter((b) => b.date === dateStr);
        if (matches.some((b) => b.status === 'CONFIRMED')) {
            return { status: 'CONFIRMED', source: 'local' };
        }
        if (matches.some((b) => b.status === 'PENDING')) {
            return { status: 'PENDING', count: matches.length, source: 'local' };
        }
        return { status: 'AVAILABLE', source: 'local' };
    }

    window.LunaroBooking = {
        CONFIG,
        generateId,
        readLocalBookings,
        saveLocalBooking,
        getQueryBooking,
        getGoogleCalendarUrl,
        downloadICS,
        formatDisplayDate,
        formatDisplayTime,
        checkDateAvailability
    };
})(window);
