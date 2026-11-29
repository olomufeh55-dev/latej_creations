import React, { useEffect } from 'react'
import { Container, Row, Col, Card, Badge } from 'react-bootstrap'
import { useSelector, useDispatch } from 'react-redux'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, ArrowRight, Users, CalendarDays, MapPin, Video } from 'lucide-react'
import { fetchTrainingsThunk, selectAllTrainings, selectAllCourses, selectTrainingsStatus } from '../../store/slices/trainingsSlice'
import { getTrainingState, getCourseState, formatCourseWhen } from '../../utils/trainingStatus'
import { useAppUi } from '../../context/AppUiContext'

const stateBadge = (state) => {
  if (state === 'open') return <Badge bg="success">Open</Badge>
  if (state === 'full') return <Badge bg="secondary">Full</Badge>
  return <Badge bg="warning" text="dark">Applications closed</Badge>
}

const TrainingDetailsPage = () => {
  const { id } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { setSubtleLoading } = useAppUi()
  const trainings = useSelector((s) => s.trainings.trainings)
  const courses = useSelector(selectAllCourses)
  const availability = useSelector((s) => s.trainings.availability)
  const instructors = useSelector((s) => s.trainings.instructors)
  const media = useSelector((s) => s.trainings.media)
  const status = useSelector(selectTrainingsStatus)

  useEffect(() => {
    if (status === 'idle') {
      setSubtleLoading(true, 'Loading training...')
      dispatch(fetchTrainingsThunk()).finally(() => setSubtleLoading(false))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const training = trainings.find((t) => t.id === id && t.is_active !== false)

  if (status !== 'loading' && !training) {
    return (
      <Container className="py-5 text-center">
        <h2 className="fw-bold">Training not found</h2>
        <p className="text-muted">This training is unavailable or has been disabled.</p>
        <Link to="/trainings" className="btn btn-primary rounded-pill px-4 py-2 mt-3">Back to Trainings</Link>
      </Container>
    )
  }

  if (!training) return null

  const trainingCourses = courses.filter((c) => c.training_id === training.id)
  const trainingState = getTrainingState(training, courses)

  return (
    <Container className="py-5">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Link to="/trainings" className="text-decoration-none small text-muted d-inline-flex align-items-center gap-1 mb-3">
          <ChevronLeft size={16} /> All trainings
        </Link>
        <div className="d-flex align-items-center gap-3 flex-wrap mb-2">
          <h1 className="display-6 text-main mb-0" style={{ fontFamily: 'var(--lt-font-serif)' }}>{training.title}</h1>
          <Badge bg={trainingState === 'open' ? 'success' : 'secondary'} className="fs-6">{trainingState === 'open' ? 'Open' : 'Full'}</Badge>
        </div>
        <p className="text-muted mb-1">{training.description}</p>
        <p className="fw-bold mb-4">NGN {Number(training.registration_fee || 0).toLocaleString()} registration fee</p>

        <h4 className="fw-bold mb-3">Courses</h4>
        {trainingCourses.length === 0 && (
          <p className="text-muted">Courses for this training are being prepared. Check back soon.</p>
        )}
        <Row className="g-4">
          {trainingCourses.map((c) => {
            const cs = getCourseState(c, availability)
            const ins = instructors.filter((x) => x.course_id === c.id)
            const gallery = media.filter((m) => m.course_id === c.id)
            return (
              <Col key={c.id} xs={12} md={6} lg={4}>
                <Card
                  className="border-0 h-100 overflow-hidden shadow-sm hover-shadow-lg transition-all"
                  onClick={() => navigate(`/trainings/${training.id}/courses/${c.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  {c.cover_url && c.cover_kind !== 'video' && (
                    <Card.Img variant="top" src={c.cover_url} style={{ height: 180, objectFit: 'cover' }} />
                  )}
                  {c.cover_url && c.cover_kind === 'video' && (
                    <div className="bg-light d-flex align-items-center justify-content-center tiny fw-bold opacity-50" style={{ height: 180 }}>
                      <Video size={24} /> VIDEO COVER
                    </div>
                  )}
                  <Card.Body className="p-4 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <h5 className="fw-bold mb-0">{c.title}</h5>
                      {stateBadge(cs.state)}
                    </div>
                    <p className="text-muted small mb-2">{c.description?.slice(0, 110)}{c.description?.length > 110 ? '…' : ''}</p>
                    <div className="small text-muted mb-1 d-flex align-items-center gap-1">
                      <CalendarDays size={14} /> {formatCourseWhen(c)}
                    </div>
                    {(c.room || c.meeting_url) && (
                      <div className="small text-muted mb-1 d-flex align-items-center gap-1">
                        {c.room ? <><MapPin size={14} /> {c.room}</> : <><Video size={14} /> Virtual</>}
                      </div>
                    )}
                    {ins.length > 0 && (
                      <div className="small text-muted mb-2">By {ins[0].name}{ins.length > 1 ? ` and ${ins.length - 1} other${ins.length - 1 === 1 ? '' : 's'}` : ''}</div>
                    )}
                    <div className="mt-auto d-flex align-items-center justify-content-between pt-2">
                      <span className="small text-muted d-flex align-items-center gap-1">
                        <Users size={14} /> {cs.state === 'open' ? `${cs.seatsLeft} seat${cs.seatsLeft === 1 ? '' : 's'} left` : cs.state === 'full' ? 'Full' : 'Closed'}
                        {gallery.length > 0 && <span> • {gallery.length} media</span>}
                      </span>
                      <span className="small fw-bold text-primary d-flex align-items-center gap-1">
                        NGN {Number(c.fee || 0).toLocaleString()} <ArrowRight size={16} />
                      </span>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            )
          })}
        </Row>
      </motion.div>
    </Container>
  )
}

export default TrainingDetailsPage
