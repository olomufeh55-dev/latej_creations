import React, { useEffect, useState } from 'react'
import { Row, Col, Card, Badge, Button, Modal, Form } from 'react-bootstrap'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { GraduationCap, Heart, ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import DashboardLayout from '../../components/dashboard/DashboardLayout'
import { fetchTrainingsThunk } from '../../store/slices/trainingsSlice'
import { useAppUi } from '../../context/AppUiContext'
import { buildLearningSupportMessage, getAdminWhatsAppLink } from '../../utils/supportWhatsapp'
import supabase from '../../utils/supabase'
import { motion } from 'framer-motion'

const MyLearningPage = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { setSubtleLoading } = useAppUi()
  const { user, profile } = useSelector((s) => s.auth)
  const trainings = useSelector((s) => s.trainings.trainings)
  const courses = useSelector((s) => s.trainings.courses)
  const trainingsStatus = useSelector((s) => s.trainings.status)

  const [enrollments, setEnrollments] = useState([])
  const [interests, setInterests] = useState([])
  const [loading, setLoading] = useState(true)
  const [supportEnr, setSupportEnr] = useState(null)
  const [supportDraft, setSupportDraft] = useState('')

  useEffect(() => {
    if (trainingsStatus === 'idle') dispatch(fetchTrainingsThunk())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainingsStatus])

  useEffect(() => {
    if (location.state?.justEnrolled) {
      // Success state already toasted on the checkout screen; clear it
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  useEffect(() => {
    if (!user) return
    const load = async () => {
      setLoading(true)
      setSubtleLoading(true, 'Loading your learning...')
      try {
        const [enrRes, intRes] = await Promise.all([
          supabase.from('latej_training_enrollments')
            .select('*, latej_course_enrollments(course_id, course_snapshot)')
            .eq('user_id', user.id)
            .eq('status', 'paid')
            .order('paid_at', { ascending: false }),
          supabase.from('latej_course_interests')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
        ])
        if (enrRes.error) throw enrRes.error
        if (intRes.error) throw intRes.error
        setEnrollments(enrRes.data || [])
        setInterests(intRes.data || [])
      } catch (err) {
        console.error('My Learning Fallout:', err)
      } finally {
        setLoading(false)
        setSubtleLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  // Prefer the frozen snapshot (immutable history); fall back to live rows.
  // Links only render when the live course still exists.
  const enrollmentDate = (enr) => {
    const d = enr.paid_at || enr.created_at
    if (!d) return null
    return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  const enrollmentView = (enr) => {
    const ce = enr.latej_course_enrollments?.[0]
    const snap = ce?.course_snapshot || {}
    const live = courses.find((c) => c.id === ce?.course_id)
    const liveTraining = trainings.find((t) => t.id === enr.training_id)
    return {
      courseTitle: snap.course?.title || live?.title || 'Course',
      trainingTitle: snap.training?.title || liveTraining?.title || '',
      courseId: ce?.course_id,
      trainingId: enr.training_id,
      hasLiveCourse: !!live
    }
  }
  const interestCourse = (i) => courses.find((c) => c.id === i.course_id)

  const openSupport = (enr) => {
    const v = enrollmentView(enr)
    setSupportDraft(buildLearningSupportMessage({
      user,
      profile,
      enrollment: enr,
      view: v,
      enrolledDateLabel: enrollmentDate(enr)
    }))
    setSupportEnr(enr)
  }
  const closeSupport = () => setSupportEnr(null)
  const confirmSupport = () => {
    window.open(getAdminWhatsAppLink(supportDraft), '_blank')
  }
  const supportView = supportEnr ? enrollmentView(supportEnr) : null

  return (
    <DashboardLayout title="My Learning" description="Your enrolled courses and interests">
      {location.state?.justEnrolled && (
        <Card className="border-0 shadow-sm rounded-4 mb-4 bg-success-light">
          <Card.Body className="d-flex align-items-center gap-3">
            <CheckCircle2 size={28} className="text-success flex-shrink-0" />
            <div>
              <strong>Enrollment confirmed{location.state.justEnrolled ? `: ${location.state.justEnrolled}` : ''}!</strong>
              <p className="mb-0 small text-muted">
                Your seat is secured{location.state.enrollmentNumber ? ` under enrollment ${location.state.enrollmentNumber}` : ''}. See you in class.
              </p>
            </div>
          </Card.Body>
        </Card>
      )}

      <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
        <GraduationCap size={20} /> Enrolled Courses
        <Badge bg="light" text="dark" className="rounded-pill">{enrollments.length}</Badge>
      </h5>
      {loading && enrollments.length === 0 ? (
        <p className="text-muted">Loading...</p>
      ) : enrollments.length === 0 ? (
        <Card className="border-0 shadow-sm rounded-4 text-center py-5 mb-4">
          <Card.Body>
            <h6 className="fw-bold">No enrollments yet</h6>
            <p className="text-muted small mb-3">Browse trainings and grab a seat in a course.</p>
            <Button variant="primary" className="rounded-pill px-4" onClick={() => navigate('/trainings')}>Explore Trainings</Button>
          </Card.Body>
        </Card>
      ) : (
        <Row className="g-3 mb-5">
          {enrollments.map((enr) => {
            const v = enrollmentView(enr)
            return (
              <Col key={enr.id} xs={12} md={6}>
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="h-100">
                  <Card className="border-0 shadow-sm rounded-4 h-100">
                    <Card.Body>
                      <Badge bg="success" className="mb-2">Paid • Enrolled</Badge>
                      <h6 className="fw-bold mb-1">{v.courseTitle}</h6>
                      <p className="tiny text-muted mb-1">{v.trainingTitle}{v.trainingTitle ? ' • ' : ''}NGN {Number(enr.amount || 0).toLocaleString()} paid</p>
                      {enr.enrollment_number && (
                        <p className="tiny fw-bold mb-1" style={{ letterSpacing: '0.08em' }}>ENROLLMENT • {enr.enrollment_number}</p>
                      )}
                      {enrollmentDate(enr) && (
                        <p className="tiny text-muted mb-2">Enrolled {enrollmentDate(enr)}</p>
                      )}
                      <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                        {v.hasLiveCourse && (
                          <Link to={`/trainings/${v.trainingId}/courses/${v.courseId}`} className="small text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                            View course <ArrowRight size={14} />
                          </Link>
                        )}
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="rounded-pill px-3 py-1 d-inline-flex align-items-center gap-1"
                          onClick={() => openSupport(enr)}
                        >
                          <MessageCircle size={14} /> Contact Support
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                </motion.div>
              </Col>
            )
          })}
        </Row>
      )}

      <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
        <Heart size={20} /> My Interests
        <Badge bg="light" text="dark" className="rounded-pill">{interests.length}</Badge>
      </h5>
      {interests.length === 0 ? (
        <p className="text-muted small">Courses you flag interest in will appear here.</p>
      ) : (
        <Row className="g-3">
          {interests.map((i) => {
            const c = interestCourse(i)
            return (
              <Col key={i.id} xs={12} md={6}>
                <Card className="border-0 shadow-sm rounded-4 h-100">
                  <Card.Body>
                    <Badge bg="warning" text="dark" className="mb-2">Interest noted</Badge>
                    <h6 className="fw-bold mb-1">{c?.title || 'Course'}</h6>
                    <p className="tiny text-muted mb-2">Submitted {i.created_at ? new Date(i.created_at).toLocaleDateString() : ''} • we will notify {i.email || 'you'}</p>
                    {c && (
                      <Link to={`/trainings/${c.training_id}/courses/${c.id}`} className="small text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                        Check for seats <ArrowRight size={14} />
                      </Link>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            )
          })}
        </Row>
      )}

      <Modal show={!!supportEnr} onHide={closeSupport} centered>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title
            className="fw-bold fs-6 text-truncate"
            style={{ maxWidth: '100%' }}
            title={supportView ? `Support — ${supportView.courseTitle}` : 'Support'}
          >
            Support — {supportView?.courseTitle || 'Course'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {supportEnr?.enrollment_number && (
            <p className="tiny fw-bold text-muted mb-2" style={{ letterSpacing: '0.08em' }}>
              ENROLLMENT • {supportEnr.enrollment_number}
            </p>
          )}
          <Form.Group>
            <Form.Label className="tiny text-uppercase fw-bold opacity-50">Message to admin (editable)</Form.Label>
            <Form.Control
              as="textarea"
              rows={12}
              value={supportDraft}
              onChange={(e) => setSupportDraft(e.target.value)}
              className="rounded-3 shadow-none"
            />
          </Form.Group>
          <p className="tiny text-muted mt-2 mb-0">This opens WhatsApp with your message ready to send.</p>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0">
          <Button variant="light" className="rounded-pill px-4" onClick={closeSupport}>Cancel</Button>
          <Button variant="primary" className="rounded-pill px-4 d-inline-flex align-items-center gap-2" onClick={confirmSupport} disabled={!supportDraft.trim()}>
            <MessageCircle size={16} /> Open WhatsApp
          </Button>
        </Modal.Footer>
      </Modal>
    </DashboardLayout>
  )
}

export default MyLearningPage
