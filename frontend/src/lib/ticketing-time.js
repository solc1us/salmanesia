const jakartaDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
})
const jakartaSchedule = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta', dateStyle: 'full', timeStyle: 'short',
})

export function todayInJakarta() {
  return jakartaDate.format()
}

export function eventStart(event) {
  return Date.parse(`${event.date}T${event.startTime}+07:00`)
}

export function formatEventSchedule(event) {
  return `${jakartaSchedule.format(eventStart(event))} WIB`
}
