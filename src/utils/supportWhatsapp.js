import { ADMIN_CONFIG } from './constants.js'

const shortId = (id) => {
  if (!id) return '-'
  return String(id).split('-')[0].toUpperCase()
}

export const buildLearningSupportMessage = ({ user, profile, enrollment, view, enrolledDateLabel } = {}) => {
  const name =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email ||
    '-'
  const email = user?.email || enrollment?.contact_email || profile?.email || '-'
  const phone =
    profile?.phone ||
    profile?.whatsapp ||
    enrollment?.contact_whatsapp ||
    user?.phone ||
    user?.user_metadata?.phone ||
    '-'
  const enrollmentNo = enrollment?.enrollment_number || shortId(enrollment?.id)
  const courseTitle = view?.courseTitle || 'Course'
  const trainingTitle = view?.trainingTitle || '-'
  const amount =
    enrollment?.amount === null || enrollment?.amount === undefined
      ? '-'
      : `NGN ${Number(enrollment.amount || 0).toLocaleString()}`
  const enrolled = enrolledDateLabel || '-'

  return [
    '*Hello La Tejcreations Support*,',
    'I need help with my course enrollment.',
    '',
    `*Name:* ${name}`,
    `*Email:* ${email}`,
    `*Phone/WhatsApp:* ${phone}`,
    `*Training:* ${trainingTitle}`,
    `*Course:* ${courseTitle}`,
    `*Enrollment No:* ${enrollmentNo}`,
    `*Amount Paid:* ${amount}`,
    `*Enrolled:* ${enrolled}`,
    '',
    'Please assist. Thank you.',
  ].join('\n')
}

export const getAdminWhatsAppDigits = () => {
  const raw = ADMIN_CONFIG?.phone || ''
  const digits = String(raw).replace(/\D/g, '')
  return digits || '2347088708552'
}

export const getAdminWhatsAppLink = (message) => {
  const digits = getAdminWhatsAppDigits()
  return `https://wa.me/${digits}?text=${encodeURIComponent(String(message || ''))}`
}
