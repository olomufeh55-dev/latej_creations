import React, { useEffect } from 'react'
import { Container, Row, Col, Card, Badge, Button } from 'react-bootstrap'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { GraduationCap, ArrowRight, Users } from 'lucide-react'
import { fetchTrainingsThunk, selectAllTrainings, selectAllCourses, selectTrainingsStatus } from '../../store/slices/trainingsSlice'
import { getTrainingState } from '../../utils/trainingStatus'
import { useAppUi } from '../../context/AppUiContext'
import TrainingAdPlayer from '../../components/ads/TrainingAdPlayer'

const TrainingsListPage = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { setSubtleLoading } = useAppUi()
  const trainings = useSelector(selectAllTrainings)
  const courses = useSelector(selectAllCourses)
  const status = useSelector(selectTrainingsStatus)

  useEffect(() => {
    if (status === 'idle') {
      setSubtleLoading(true, 'Loading trainings...')
      dispatch(fetchTrainingsThunk()).finally(() => setSubtleLoading(false))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  return (
    <Container className="py-5">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <span className="text-primary text-uppercase tracking-widest fw-bold small mb-2 d-block">Learn With Us</span>
        <h1 className="display-5 text-main mb-2" style={{ fontFamily: 'var(--lt-font-serif)' }}>Trainings</h1>
        <p className="text-muted mb-5">Hands-on classes grouped by level. Pick a training, then choose your course.</p>

        {status === 'loading' && trainings.length === 0 && (
          <p className="text-muted">Loading trainings...</p>
        )}

        {status !== 'loading' && trainings.length === 0 && (
          <Card className="border-0 shadow-sm rounded-4 text-center py-5">
            <Card.Body>
              <GraduationCap size={40} className="text-muted opacity-50 mb-3" />
              <h5 className="fw-bold">No trainings yet</h5>
              <p className="text-muted mb-0">Check back soon — new classes are on the way.</p>
            </Card.Body>
          </Card>
        )}

        <Row className="g-4">
          {trainings.map((t, i) => {
            const state = getTrainingState(t, courses)
            const count = courses.filter((c) => c.training_id === t.id).length
            return (
              <Col key={t.id} xs={12} md={6} lg={4}>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(i, 5) * 0.08 }}
                  className="h-100"
                >
                  <Card
                    className="border-0 h-100 overflow-hidden shadow-sm hover-shadow-lg transition-all cursor-pointer"
                    onClick={() => navigate(`/trainings/${t.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <Card.Body className="p-4 d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <h5 className="fw-bold mb-0">{t.title}</h5>
                        <Badge bg={state === 'open' ? 'success' : 'secondary'}>{state === 'open' ? 'Open' : 'Full'}</Badge>
                      </div>
                      <p className="text-muted small mb-3">{t.description?.slice(0, 140)}{t.description?.length > 140 ? '…' : ''}</p>
                      <div className="mt-auto d-flex align-items-center justify-content-between">
                        <span className="small text-muted d-flex align-items-center gap-1">
                          <Users size={14} /> {count} course{count === 1 ? '' : 's'}
                        </span>
                        <span className="small fw-bold text-primary d-flex align-items-center gap-1">
                          NGN {Number(t.registration_fee || 0).toLocaleString()}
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
      {/* Trainings Ad Videos: floating infinite-loop player (admin-owned library) */}
      <TrainingAdPlayer />
    </Container>
  )
}

export default TrainingsListPage
