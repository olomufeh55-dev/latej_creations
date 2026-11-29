/**
 * Shared course/training status helpers for the public browsing flow.
 * Single source of truth for open / full / closed states.
 */
export const getCourseState = (course, availability = {}) => {
  if (!course || course.is_active === false) return { state: 'disabled', seatsLeft: 0 }
  const avail = availability[course.id] || { paid_count: 0, held_count: 0 }
  const paid = Number(avail.paid_count || 0)
  const held = Number(avail.held_count || 0)
  const seatsLeft = Math.max(0, (course.capacity || 0) - paid - held)
  if (course.application_deadline && new Date(course.application_deadline) < new Date()) {
    return { state: 'closed', seatsLeft }
  }
  if (seatsLeft <= 0) return { state: 'full', seatsLeft: 0 }
  return { state: 'open', seatsLeft }
}

export const getTrainingState = (training, courses, availability = {}) => {
  if (!training || training.is_active === false) return 'disabled'
  const visible = (courses || []).filter((c) => c.training_id === training.id && c.is_active !== false)
  if (visible.length === 0) return 'empty'
  const anyOpen = visible.some((c) => getCourseState(c, availability).state === 'open')
  return anyOpen ? 'open' : 'full'
}

export const formatCourseWhen = (course) => {
  const ordinal = (n) => {
    const s = ['th', 'st', 'nd', 'rd']
    const v = n % 100
    return n + (s[(v - 20) % 10] || s[v] || s[0])
  }
  const parts = []
  if (course?.start_date) {
    const d = new Date(course.start_date)
    parts.push(`${d.toLocaleDateString('en-GB', { weekday: 'long' })}, ${ordinal(d.getDate())} ${d.toLocaleDateString('en-GB', { month: 'long' })} ${d.getFullYear()}`)
  }
  if (course?.duration_seconds !== null && course?.duration_seconds !== undefined && course?.duration_seconds !== '') {
    const days = Math.round((Number(course.duration_seconds) / 86400) * 100) / 100
    if (Number.isFinite(days)) parts.push(`${days} day${days === 1 ? '' : 's'} course`)
  }
  return parts.length > 0 ? parts.join(' - ') : 'Dates to be announced'
}
