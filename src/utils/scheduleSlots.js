export function normalizeTimeKey(timeString) {
  if (!timeString) return 'unknown';
  if (/^\d{1,2}:\d{2}$/.test(timeString)) {
    const [hours, minutes] = timeString.split(':');
    return `${hours.padStart(2, '0')}:${minutes}`;
  }
  try {
    const parsed = new Date(timeString);
    if (!isNaN(parsed.getTime())) {
      const hours = String(parsed.getHours()).padStart(2, '0');
      const minutes = String(parsed.getMinutes()).padStart(2, '0');
      return `${hours}:${minutes}`;
    }
  } catch {
    // fall through
  }
  return String(timeString);
}

export function appointmentScheduleSlot(appointment) {
  let date = '';
  const dateValue = appointment?.date;
  if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
    const year = dateValue.getFullYear();
    const month = String(dateValue.getMonth() + 1).padStart(2, '0');
    const day = String(dateValue.getDate()).padStart(2, '0');
    date = `${year}-${month}-${day}`;
  } else if (typeof dateValue === 'string') {
    date = dateValue.slice(0, 10);
  }

  let time = '';
  const rawTime = appointment?.time || appointment?.startTime || '';
  const clock = String(rawTime).match(/(\d{1,2}):(\d{2})/);
  if (clock) {
    time = `${clock[1].padStart(2, '0')}:${clock[2]}`;
  }

  return { date, time };
}

export function groupAppointmentsByTimeSlot(dayAppointments) {
  const groups = new Map();
  for (const appointment of dayAppointments) {
    const key = normalizeTimeKey(appointment.time);
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        time: appointment.time,
        duration: appointment.duration || 60,
        appointments: []
      });
    }
    const group = groups.get(key);
    group.appointments.push(appointment);
    group.duration = Math.max(group.duration || 60, appointment.duration || 60);
  }
  return Array.from(groups.values()).sort((a, b) =>
    normalizeTimeKey(a.time).localeCompare(normalizeTimeKey(b.time))
  );
}

export function dropdownStyleForAnchor(rect, menuHeight) {
  const gap = 4;
  const spaceBelow = window.innerHeight - rect.bottom - gap;
  let top = rect.bottom + gap;
  if (menuHeight > spaceBelow) {
    top = Math.max(gap, rect.top - menuHeight - gap);
  }
  return {
    top: `${top}px`,
    left: `${rect.left}px`
  };
}
