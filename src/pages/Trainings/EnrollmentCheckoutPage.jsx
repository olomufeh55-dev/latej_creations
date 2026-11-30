import React, { useEffect, useState } from 'react'
import { Container, Card, Button, Badge, Form } from 'react-bootstrap'
import { useSelector, useDispatch } from 'react-redux'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ShieldCheck, ArrowRight } from 'lucide-react'
import { usePaystackPayment } from 'react-paystack'
import { fetchTrainingsThunk, selectAllCourses, selectTrainingsStatus } from '../../store/slices/trainingsSlice'
import { getCourseState } from '../../utils/trainingStatus'
import { PAYSTACK_CONFIG } from '../../utils/paystack'
import { useAppUi } from '../../context/AppUiContext'
import supabase from '../../utils/supabase'

const EnrollmentCheckoutPage = () => {
  const { courseId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { setSubtleLoading, setGlobalLoading, addAlert } = useAppUi()
  const courses = useSelector(selectAllCourses)
  const availability = useSelector((s) => s.trainings.availability)
  const status = useSelector(selectTrainingsStatus)
  const { isAuthenticated, user } = useSelector((s) => s.auth)

  const [pending, setPending] = useState(null)
  const [placing, setPlacing] = useState(false)
  const [whatsapp, setWhatsapp] = useState('')

  useEffect(() => {
    if (status === 'idle') dispatch(fetchTrainingsThunk())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const course = courses.find((c) => c.id === courseId && c.is_active !== false)

  const paystackConfig = {
    reference: pending?.txRef || '',
    email: user?.email || '',
    amount: Math.round(Number(pending?.total || 0) * 100),
    publicKey: PAYSTACK_CONFIG.PUBLIC_KEY,
    currency: 'NGN',
    metadata: {
      transaction_type: 'latej_training_enrollment',
      course_enrollment_id: pending?.courseEnrollmentId || '',
      user_id: user?.id || '',
      email: user?.email || ''
    }
  }
  const initializePayment = usePaystackPayment(paystackConfig)

  useEffect(() => {
    if (!pending) return
    if (Number(pending.total) <= 0) {
      // Free enrollment: confirm instantly with no Paystack step
      const confirmFree = async () => {
        try {
          const { data, error } = await supabase.rpc('latej_confirm_enrollment_paid', {
            p_tx_ref: pending.txRef,
            p_amount_kobo: 0
          })
          if (error) throw error
          if (!data?.success) throw new Error('Could not confirm free enrollment.')
          let enrollmentNumber = null
          try {
            const row = await supabase.from('latej_course_enrollments')
              .select('enrollment_number')
              .eq('id', data.course_enrollment_id)
              .single()
            enrollmentNumber = row.data?.enrollment_number || null
          } catch { /* fall back to title-only banner */ }
          addAlert('Enrollment confirmed! See you in class.', 'success')
          navigate('/dashboard/learning', { replace: true, state: { justEnrolled: course?.title, enrollmentNumber } })
        } catch (err) {
          addAlert(err.message || 'Could not confirm enrollment.', 'error')
          setPending(null)
        } finally {
          setGlobalLoading(false)
        }
      }
      confirmFree()
      return
    }
    initializePayment({
      onSuccess: (response) => {
        if (response.status === 'success') {
          addAlert('Payment successful! Confirming your seat...', 'success')
          setTimeout(async () => {
            let enrollmentNumber = null
            try {
              const { data } = await supabase.from('latej_course_enrollments')
                .select('enrollment_number')
                .eq('id', pending.courseEnrollmentId)
                .single()
              enrollmentNumber = data?.enrollment_number || null
            } catch { /* fall back to title-only banner */ }
            navigate('/dashboard/learning', { replace: true, state: { justEnrolled: course?.title, enrollmentNumber } })
          }, 1500)
        }
      },
      onClose: async () => {
        setGlobalLoading(true, 'Releasing your held seat...')
        try {
          await supabase.rpc('latej_release_enrollment_hold', {
            p_course_enrollment_id: pending.courseEnrollmentId
          })
          addAlert('Payment cancelled. Your held seat has been released.', 'info')
          navigate(`/courses/${courseId}`)
        } catch (err) {
          addAlert('Payment cancelled.', 'info')
          navigate(`/courses/${courseId}`)
        } finally {
          setGlobalLoading(false)
          setPending(null)
        }
      }
    })
    setPending(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending])

  const handlePay = async () => {
    if (!isAuthenticated || !user) {
      navigate('/login', { state: { from: `/courses/${courseId}` } })
      return
    }
    setPlacing(true)
    setGlobalLoading(true, 'Holding your seat...')
    try {
      const txRef = `LTJ_ENR_${user.id.split('-')[0]}_${Date.now()}`
      const { data, error } = await supabase.rpc('latej_create_enrollment_hold', {
        p_user_id: user.id,
        p_course_id: courseId,
        p_tx_ref: txRef,
        p_contact_email: user.email || null,
        p_contact_whatsapp: whatsapp.trim() || null
      })
      if (error) throw error
      setPending({
        txRef,
        total: Number(data.total),
        courseEnrollmentId: data.course_enrollment_id
      })
    } catch (err) {
      addAlert(err.message || 'Could not start enrollment.', 'error')
      setGlobalLoading(false)
    } finally {
      setPlacing(false)
    }
  }

  if (status !== 'loading' && !course) {
    return (
      <Container className="py-5 text-center">
        <h2 className="fw-bold">Enrollment unavailable</h2>
        <p className="text-muted">This course is unavailable or has been disabled.</p>
        <Link to="/courses" className="btn btn-primary rounded-pill px-4 py-2 mt-3">Back to Academy</Link>
      </Container>
    )
  }
  if (!course) return null

  const cs = getCourseState(course, availability)
  const total = Number(course.registration_fee || 0) + Number(course.fee || 0)

  if (cs.state !== 'open') {
    return (
      <Container className="py-5 text-center">
        <h2 className="fw-bold">{cs.state === 'full' ? 'This course is full' : 'Applications are closed'}</h2>
        <p className="text-muted">You can no longer enroll in this course right now.</p>
        <Link to={`/courses/${courseId}`} className="btn btn-primary rounded-pill px-4 py-2 mt-3">Back to Course</Link>
      </Container>
    )
  }

  return (
    <Container className="py-5" style={{ maxWidth: 640 }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Link to={`/courses/${courseId}`} className="text-decoration-none small text-muted d-inline-flex align-items-center gap-1 mb-3">
          <ChevronLeft size={16} /> Back to course
        </Link>
        <h1 className="fw-bold text-main mb-1">Confirm Enrollment</h1>
        <p className="text-muted mb-4">{course.title} • Latej Academy</p>

        <Card className="border-0 shadow-sm rounded-4">
          <Card.Body className="p-4">
            <div className="d-flex justify-content-between small mb-2">
              <span className="text-muted">Registration</span>
              <strong>NGN {Number(course.registration_fee || 0).toLocaleString()}</strong>
            </div>
            <div className="d-flex justify-content-between small mb-3">
              <span className="text-muted">Course fee ({course.title})</span>
              <strong>NGN {Number(course.fee || 0).toLocaleString()}</strong>
            </div>
            <div className="d-flex justify-content-between fw-bold border-top pt-3 mb-1">
              <span>Total due</span>
              <span>NGN {total.toLocaleString()}</span>
            </div>
            <p className="tiny text-muted mb-3 d-flex align-items-center gap-1">
              <ShieldCheck size={14} className="text-success" />
              {total > 0
                ? 'Your seat is held for 30 minutes while you pay. Unpaid holds are released automatically.'
                : 'This enrollment is free — confirming instantly with no payment step.'}
            </p>
            <Form.Group className="mb-4">
              <Form.Label className="tiny text-uppercase fw-bold opacity-50">WhatsApp number (optional)</Form.Label>
              <Form.Control
                type="tel"
                placeholder="e.g. 0803 123 4567"
                className="rounded-3"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
              />
              <Form.Text muted>For class updates on WhatsApp. You can skip this.</Form.Text>
            </Form.Group>
            <Button variant="primary" className="w-100 rounded-pill py-3 fw-bold" disabled={placing} onClick={handlePay}>
              {placing ? 'Holding your seat...' : total > 0 ? <>Pay NGN {total.toLocaleString()} <ArrowRight size={16} className="ms-1" /></> : 'Confirm Free Enrollment'}
            </Button>
          </Card.Body>
        </Card>
      </motion.div>
    </Container>
  )
}

export default EnrollmentCheckoutPage
