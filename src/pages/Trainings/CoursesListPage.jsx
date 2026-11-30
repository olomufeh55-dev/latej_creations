import React, { useEffect } from 'react'
import { Container, Row, Col, Card, Badge } from 'react-bootstrap'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { GraduationCap, ArrowRight, Users } from 'lucide-react'
import { fetchTrainingsThunk, selectAllCourses, selectTrainingsStatus } from '../../store/slices/trainingsSlice'
import { getCourseState } from '../../utils/trainingStatus'
import { useAppUi } from '../../context/AppUiContext'
import TrainingAdPlayer from '../../components/ads/TrainingAdPlayer'

const CoursesListPage = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { setSubtleLoading } = useAppUi()
  const courses = useSelector(selectAllCourses)
  const availability = useSelector((s) => s.trainings.availability)
  const status = useSelector(selectTrainingsStatus)

  useEffect(() => {
    if (status === 'idle') {
      setSubtleLoading(true, 'Loading Academy...')
      dispatch(fetchTrainingsThunk()).finally(() => setSubtleLoading(false))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  return (
    <Container className="py-5">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <span className="text-primary text-uppercase tracking-widest fw-bold small mb-2 d-block">Learn With Us</span>
        <h1 className="display-5 text-main mb-2" style={{ fontFamily: 'var(--lt-font-serif)' }}>Latej Academy</h1>
        <p className="text-muted mb-5">Hands-on classes. Pick a course — registration + course fee paid together.</p>

        {status === 'loading' && courses.length === 0 && (
          <p className="text-muted">Loading courses...</p>
        )}

        {status !== 'loading' && courses.length === 0 && (
          <Card className="border-0 shadow-sm rounded-4 text-center py-5">
            <Card.Body>
              <GraduationCap size={40} className="text-muted opacity-50 mb-3" />
              <h5 className="fw-bold">No courses yet</h5>
              <p className="text-muted mb-0">Check back soon — new classes are on the way.</p>
            </Card.Body>
          </Card>
        )}

        <Row className="g-4">
          {courses.map((c, i) => {
            const cs = getCourseState(c, availability)
            const total = Number(c.registration_fee || 0) + Number(c.fee || 0)
            return (
              <Col key={c.id} xs={12} md={6} lg={4}>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(i, 5) * 0.08 }}
                  className="h-100"
                >
                  <Card
                    className="border-0 h-100 overflow-hidden shadow-sm hover-shadow-lg transition-all cursor-pointer"
                    onClick={() => navigate(`/courses/${c.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    {c.cover_url && c.cover_kind !== 'video' && (
                      <Card.Img variant="top" src={c.cover_url} style={{ height: 180, objectFit: 'cover' }} />
                    )}
                    <Card.Body className="p-4 d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <h5 className="fw-bold mb-0">{c.title}</h5>
                        <Badge bg={cs.state === 'open' ? 'success' : cs.state === 'full' ? 'secondary' : 'warning'} text={cs.state === 'closed' ? 'dark' : undefined}>
                          {cs.state === 'open' ? 'Open' : cs.state === 'full' ? 'Full' : 'Closed'}
                        </Badge>
                      </div>
                      <p className="text-muted small mb-3">{c.description?.slice(0, 140)}{c.description?.length > 140 ? '…' : ''}</p>
                      <div className="mt-auto d-flex align-items-center justify-content-between">
                        <span className="small text-muted d-flex align-items-center gap-1">
                          <Users size={14} /> {cs.state === 'open' ? `${cs.seatsLeft} seats left` : cs.state}
                        </span>
                        <span className="small fw-bold text-primary d-flex align-items-center gap-1">
                          NGN {total.toLocaleString()}
                          <ArrowRight size={16} />
                        </span>
                      </div>
                    </Card.Body>
                  </Card>
                </motion.div>
              </Col>
            )
          })}
        </Row>
      </motion.div>
      {/* Academy Ad Videos: floating infinite-loop player (admin-owned library) */}
      <TrainingAdPlayer />
    </Container>
  )
}

export default CoursesListPage
