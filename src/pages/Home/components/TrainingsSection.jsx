import React, { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, GraduationCap, Users } from 'lucide-react'
import { fetchTrainingsThunk } from '../../../store/slices/trainingsSlice'

const TrainingsSection = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const trainings = useSelector((s) => s.trainings.trainings)
  const courses = useSelector((s) => s.trainings.courses)
  const status = useSelector((s) => s.trainings.status)

  useEffect(() => {
    if (status === 'idle') dispatch(fetchTrainingsThunk())
  }, [status, dispatch])

  if (status !== 'succeeded' && trainings.length === 0) return null
  const display = trainings.slice(0, 3)
  if (display.length === 0) return null

  return (
    <section className="py-5" style={{ backgroundColor: 'var(--lt-bg-ivory)' }}>
      <div className="container py-lg-5">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-5 gap-3">
          <div>
            <span className="text-primary text-uppercase tracking-widest fw-bold small mb-2 d-block">Learn With Us</span>
            <h2 className="display-5 text-main mb-0" style={{ fontFamily: 'var(--lt-font-serif)' }}>
              Trainings
            </h2>
          </div>
          <motion.button
            whileHover={{ x: 5 }}
            onClick={() => navigate('/trainings')}
            className="btn btn-link text-primary text-decoration-none fw-bold p-0 d-flex align-items-center gap-2"
          >
            Explore All Trainings <ArrowRight size={20} />
          </motion.button>
        </div>

        <div className="row g-4">
          {display.map((t, index) => {
            const count = courses.filter((c) => c.training_id === t.id).length
            return (
              <div key={t.id} className="col-12 col-md-6 col-lg-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => navigate(`/trainings/${t.id}`)}
                  className="card border-0 h-100 overflow-hidden cursor-pointer shadow-sm hover-shadow-lg transition-all p-4"
                  style={{ cursor: 'pointer' }}
                >
                  <div className="bg-primary-light p-3 rounded-4 text-primary shadow-sm mb-3 align-self-start">
                    <GraduationCap size={22} />
                  </div>
                  <h5 className="fw-bold text-main">{t.title}</h5>
                  <p className="text-muted small mb-3">{t.description?.slice(0, 100)}{t.description?.length > 100 ? '…' : ''}</p>
                  <div className="mt-auto d-flex align-items-center justify-content-between">
                    <span className="small text-muted d-flex align-items-center gap-1">
                      <Users size={14} /> {count} course{count === 1 ? '' : 's'}
                    </span>
                    <span className="small fw-bold text-primary">NGN {Number(t.registration_fee || 0).toLocaleString()}</span>
                  </div>
                </motion.div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default TrainingsSection
