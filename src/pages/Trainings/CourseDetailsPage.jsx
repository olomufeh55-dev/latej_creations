import React, { useEffect, useState } from 'react'
import { Container, Row, Col, Card, Badge, Button, Form, Modal } from 'react-bootstrap'
import { useSelector, useDispatch } from 'react-redux'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, CalendarDays, MapPin, Video, Users, Award, ArrowRight, X, Play } from 'lucide-react'
import { fetchTrainingsThunk, selectAllCourses, selectTrainingsStatus } from '../../store/slices/trainingsSlice'
import { getCourseState, formatCourseWhen } from '../../utils/trainingStatus'
import { useAppUi } from '../../context/AppUiContext'
import supabase from '../../utils/supabase'

const CourseDetailsPage = () => {
  const { courseId } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const courses = useSelector(selectAllCourses)
  const availability = useSelector((s) => s.trainings.availability)
  const instructors = useSelector((s) => s.trainings.instructors)
  const media = useSelector((s) => s.trainings.media)
  const status = useSelector(selectTrainingsStatus)
  const { isAuthenticated, user } = useSelector((s) => s.auth)
  const { setSubtleLoading, setGlobalLoading, addAlert } = useAppUi()
  const [interest, setInterest] = useState({ name: '', whatsapp: '', email: '' })
  const [interestSent, setInterestSent] = useState(false)
  const [interestSaving, setInterestSaving] = useState(false)
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    if (status === 'idle') {
      setSubtleLoading(true, 'Loading course...')
      dispatch(fetchTrainingsThunk()).finally(() => setSubtleLoading(false))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const course = courses.find((c) => c.id === courseId && c.is_active !== false)

  if (status !== 'loading' && !course) {
    return (
      <Container className="py-5 text-center">
        <h2 className="fw-bold">Course not found</h2>
        <p className="text-muted">This course is unavailable or has been disabled.</p>
        <Link to="/courses" className="btn btn-primary rounded-pill px-4 py-2 mt-3">Back to Academy</Link>
      </Container>
    )
  }

  if (!course) return null

  const cs = getCourseState(course, availability)
  const ins = instructors.filter((x) => x.course_id === course.id)
  const gallery = media.filter((m) => m.course_id === course.id)
  const total = Number(course.registration_fee || 0) + Number(course.fee || 0)
  const perks = course.registration_perks || []

  const handleEnroll = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/courses/${courseId}` } })
      return
    }
    navigate(`/courses/${courseId}/enroll`)
  }

  const handleInterestSubmit = async (e) => {
    e.preventDefault()
    if (!interest.name.trim() || !interest.whatsapp.trim() || !interest.email.trim()) {
      addAlert('Please fill in your name, WhatsApp number, and email.', 'warning')
      return
    }
    setInterestSaving(true)
    try {
      const { error } = await supabase.from('latej_course_interests').insert({
        course_id: course.id,
        name: interest.name.trim(),
        whatsapp: interest.whatsapp.trim(),
        email: interest.email.trim(),
        user_id: user?.id || null
      })
      if (error) throw error
      setInterestSent(true)
      addAlert('Interest recorded! We will notify you when a seat opens.', 'success')
    } catch (err) {
      addAlert(err.message || 'Could not record your interest.', 'error')
    } finally {
      setInterestSaving(false)
    }
  }

  return (
    <Container className="py-5">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Link to="/courses" className="text-decoration-none small text-muted d-inline-flex align-items-center gap-1 mb-3">
          <ChevronLeft size={16} /> Latej Academy
        </Link>

        <Row className="g-4">
          <Col xs={12} lg={7}>
            {course.cover_url && course.cover_kind !== 'video' && (
              <img src={course.cover_url} alt={course.title} className="w-100 rounded-4 shadow-sm mb-4" style={{ maxHeight: 420, objectFit: 'cover' }} />
            )}
            {course.cover_url && course.cover_kind === 'video' && (
              <video src={course.cover_url} controls className="w-100 rounded-4 shadow-sm mb-4" style={{ maxHeight: 420 }} />
            )}
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <h1 className="fw-bold text-main mb-0">{course.title}</h1>
              {cs.state === 'open' && <Badge bg="success">Open</Badge>}
              {cs.state === 'full' && <Badge bg="secondary">Full</Badge>}
              {cs.state === 'closed' && <Badge bg="warning" text="dark">Applications closed</Badge>}
              {course.certificate_available && <Badge bg="info"><Award size={12} className="me-1" />Certificate</Badge>}
            </div>
            <p className="text-muted">{course.description}</p>

            <div className="d-flex flex-column gap-2 my-4">
              <span className="d-flex align-items-center gap-2"><CalendarDays size={16} className="text-primary" /> {formatCourseWhen(course)}</span>
              {(course.room || course.meeting_url) && (
                <span className="d-flex align-items-center gap-2">
                  {course.room ? <><MapPin size={16} className="text-primary" /> {course.room}</> : <><Video size={16} className="text-primary" /> Virtual class {course.meeting_url ? `(link shared after enrollment)` : ''}</>}
                </span>
              )}
              {course.level && <span className="text-capitalize small text-muted">Level: {course.level}</span>}
              {course.prerequisites && <span className="small"><strong>Prerequisites:</strong> {course.prerequisites}</span>}
              {course.materials_needed && <span className="small"><strong>What you need:</strong> {course.materials_needed}</span>}
              {course.learning_outcomes && <span className="small"><strong>You will learn:</strong> {course.learning_outcomes}</span>}
              {course.what_to_bring && <span className="small"><strong>Bring:</strong> {course.what_to_bring}</span>}
              {course.language && <span className="small text-muted">Language: {course.language}</span>}
              {perks.length > 0 && (
                <span className="small"><strong>Registration gives you:</strong>
                  <ul className="mb-0 mt-1">{perks.map((pk, i) => <li key={i}><strong className="text-capitalize">{pk.type}:</strong> {pk.value}</li>)}</ul>
                </span>
              )}
            </div>

            {ins.length > 0 && (
              <>
                <h5 className="fw-bold mt-4 mb-3">Instructors</h5>
                <div className="d-flex flex-column gap-3">
                  {ins.map((x) => (
                    <div key={x.id} className="d-flex gap-3 align-items-start bg-white rounded-4 p-3 shadow-sm border border-light">
                      {x.image_url
                        ? <img src={x.image_url} alt={x.name} style={{ width: 56, height: 56, objectFit: 'cover' }} className="rounded-3 flex-shrink-0" />
                        : <div className="rounded-3 bg-light d-flex align-items-center justify-content-center flex-shrink-0 fw-bold text-muted" style={{ width: 56, height: 56 }}>{x.name?.charAt(0)}</div>}
                      <div>
                        <div className="fw-bold">{x.name}{ins.indexOf(x) === 0 && <Badge bg="light" text="dark" className="ms-2 tiny">Primary</Badge>}</div>
                        {x.role && <div className="tiny text-muted text-uppercase fw-bold">{x.role}</div>}
                        {x.bio && <div className="small text-muted mt-1">{x.bio}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {gallery.length > 0 && (
              <>
                <h5 className="fw-bold mt-4 mb-3">Gallery</h5>
                <Row className="g-3">
                  {gallery.map((m, idx) => (
                    <Col key={m.id} xs={6} md={4}>
                      <div
                        onClick={() => setLightbox(idx)}
                        className="position-relative overflow-hidden rounded-3"
                        style={{ height: 160, cursor: 'zoom-in', background: '#000' }}
                        title={m.title || 'Open fullscreen'}
                      >
                        {m.kind === 'video'
                          ? (
                            <>
                              <video src={m.url} muted playsInline preload="metadata" className="w-100 h-100" style={{ objectFit: 'cover', pointerEvents: 'none' }} />
                              <span className="position-absolute top-50 start-50 translate-middle d-flex align-items-center justify-content-center rounded-circle bg-dark bg-opacity-50 text-white" style={{ width: 44, height: 44 }}>
                                <Play size={20} fill="currentColor" />
                              </span>
                            </>
                          )
                          : <img src={m.url} alt={m.title || course.title} className="w-100 h-100" style={{ objectFit: 'cover' }} />}
                      </div>
                    </Col>
                  ))}
                </Row>
                <p className="tiny text-muted mt-2 mb-0">Tap any item to view fullscreen.</p>
              </>
            )}
          </Col>

          <Col xs={12} lg={5}>
            <Card className="border-0 shadow-sm rounded-4 position-sticky" style={{ top: 100 }}>
              <Card.Body className="p-4">
                <h5 className="fw-bold mb-3">Enrollment</h5>
                <div className="d-flex justify-content-between small mb-1">
                  <span className="text-muted">Training registration (Latej Academy)</span>
                  <strong>NGN {Number(course.registration_fee || 0).toLocaleString()}</strong>
                </div>
                <div className="d-flex justify-content-between small mb-3">
                  <span className="text-muted">Course fee ({course.title})</span>
                  <strong>NGN {Number(course.fee || 0).toLocaleString()}</strong>
                </div>
                <div className="d-flex justify-content-between fw-bold border-top pt-3 mb-3">
                  <span>Total due</span>
                  <span>NGN {total.toLocaleString()}</span>
                </div>
                <div className="small text-muted mb-3 d-flex align-items-center gap-1">
                  <Users size={14} />
                  {cs.state === 'open' && `${cs.seatsLeft} of ${course.capacity} seats left`}
                  {cs.state === 'full' && `Full (${course.capacity} seats taken)`}
                  {cs.state === 'closed' && 'Applications are closed'}
                </div>
                <Button
                  variant={cs.state === 'open' ? 'primary' : 'light'}
                  className="w-100 rounded-pill py-3 fw-bold"
                  disabled={cs.state !== 'open'}
                  onClick={handleEnroll}
                >
                  {cs.state === 'open' ? <>Enroll Now <ArrowRight size={16} className="ms-1" /></> : cs.state === 'full' ? 'Course Full' : 'Applications Closed'}
                </Button>
                {!isAuthenticated && cs.state === 'open' && (
                  <p className="tiny text-muted text-center mt-2 mb-0">You will be asked to sign in to complete enrollment.</p>
                )}
                {cs.state === 'full' && !interestSent && (
                  <Form onSubmit={handleInterestSubmit} className="mt-3 pt-3 border-top">
                    <p className="fw-bold small mb-1">Join the interest list</p>
                    <p className="tiny text-muted mb-3">Leave your details and we will notify you when a seat opens.</p>
                    <Form.Group className="mb-2">
                      <Form.Control size="sm" className="rounded-3" placeholder="Full name *" value={interest.name} onChange={(e) => setInterest({ ...interest, name: e.target.value })} />
                    </Form.Group>
                    <Form.Group className="mb-2">
                      <Form.Control size="sm" className="rounded-3" placeholder="WhatsApp number *" value={interest.whatsapp} onChange={(e) => setInterest({ ...interest, whatsapp: e.target.value })} />
                    </Form.Group>
                    <Form.Group className="mb-3">
                      <Form.Control size="sm" type="email" className="rounded-3" placeholder="Email address *" value={interest.email} onChange={(e) => setInterest({ ...interest, email: e.target.value })} />
                    </Form.Group>
                    <Button type="submit" variant="outline-primary" size="sm" className="w-100 rounded-pill fw-bold" disabled={interestSaving}>
                      {interestSaving ? 'Submitting...' : 'Notify Me'}
                    </Button>
                  </Form>
                )}
                {cs.state === 'full' && interestSent && (
                  <p className="small text-success text-center mt-3 mb-0 fw-bold">You are on the interest list for this course.</p>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </motion.div>

      <Modal
        show={lightbox !== null}
        onHide={() => setLightbox(null)}
        centered
        size="xl"
        contentClassName="bg-dark border-0"
        onKeyDown={(e) => {
          if (e.key === 'Escape') setLightbox(null)
          if (e.key === 'ArrowRight') setLightbox((i) => (i + 1) % gallery.length)
          if (e.key === 'ArrowLeft') setLightbox((i) => (i - 1 + gallery.length) % gallery.length)
        }}
      >
        <Modal.Body className="p-2 p-md-3 position-relative">
          <Button
            variant="dark"
            size="sm"
            className="position-absolute rounded-circle p-2"
            style={{ top: 16, right: 16, zIndex: 2 }}
            onClick={() => setLightbox(null)}
            title="Close"
          >
            <X size={18} />
          </Button>
          {lightbox !== null && gallery[lightbox] && (
            <>
              <div className="d-flex align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
                {gallery.length > 1 && (
                  <Button variant="dark" size="sm" className="rounded-circle p-2 me-2 flex-shrink-0" onClick={() => setLightbox((lightbox - 1 + gallery.length) % gallery.length)} title="Previous">
                    <ChevronLeft size={22} />
                  </Button>
                )}
                <div className="flex-grow-1 text-center" style={{ minWidth: 0 }}>
                  {gallery[lightbox].kind === 'video'
                    ? <video key={gallery[lightbox].id} src={gallery[lightbox].url} controls autoPlay playsInline preload="auto" className="rounded-3" style={{ maxWidth: '100%', maxHeight: '72vh', background: '#000' }} />
                    : <img src={gallery[lightbox].url} alt={gallery[lightbox].title || course.title} className="rounded-3" style={{ maxWidth: '100%', maxHeight: '72vh', objectFit: 'contain' }} />}
                  <div className="text-white-50 small mt-2">
                    {gallery[lightbox].title || course.title} • {lightbox + 1} / {gallery.length}
                  </div>
                </div>
                {gallery.length > 1 && (
                  <Button variant="dark" size="sm" className="rounded-circle p-2 ms-2 flex-shrink-0" onClick={() => setLightbox((lightbox + 1) % gallery.length)} title="Next">
                    <ChevronRight size={22} />
                  </Button>
                )}
              </div>
              {gallery.length > 1 && (
                <div className="d-flex gap-2 justify-content-center mt-3 flex-wrap">
                  {gallery.map((m, i) => (
                    <div
                      key={m.id}
                      onClick={() => setLightbox(i)}
                      className={`rounded-2 overflow-hidden ${i === lightbox ? 'border border-primary border-2' : 'opacity-50'}`}
                      style={{ width: 56, height: 56, cursor: 'pointer', background: '#000' }}
                    >
                      {m.kind === 'video'
                        ? <video src={m.url} muted playsInline preload="metadata" className="w-100 h-100" style={{ objectFit: 'cover', pointerEvents: 'none' }} />
                        : <img src={m.url} alt="" className="w-100 h-100" style={{ objectFit: 'cover' }} />}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Modal.Body>
      </Modal>
    </Container>
  )
}

export default CourseDetailsPage
