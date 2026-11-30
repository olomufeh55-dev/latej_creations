import React, { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, GraduationCap, Users } from 'lucide-react'
import { fetchTrainingsThunk } from '../../../store/slices/trainingsSlice'
import { getCourseState } from '../../../utils/trainingStatus'

const TrainingsSection = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const courses = useSelector((s) => s.trainings.courses)
  const availability = useSelector((s) => s.trainings.availability)
  const status = useSelector((s) => s.trainings.status)

  useEffect(() => {
    if (status === 'idle') dispatch(fetchTrainingsThunk())
  }, [status, dispatch])

  if (status !== 'succeeded' && courses.length === 0) return null
  const display = courses.slice(0, 3)
  if (display.length === 0) return null

  return (
    <section className="py-5" style={{ backgroundColor: 'var(--lt-bg-ivory)' }}>
      <div className="container py-lg-5">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-5 gap-3">
          <div>
            <span className="text-primary text-uppercase tracking-widest fw-bold small mb-2 d-block">Learn With Us</span>
            <h2 className="display-5 text-main mb-0" style={{ fontFamily: 'var(--lt-font-serif)' }}>
              Latej Academy
            </h2>
          </div>
          <motion.button
            whileHover={{ x: 5 }}
            onClick={() => navigate('/courses')}
            className="btn btn-link text-primary text-decoration-none fw-bold p-0 d-flex align-items-center gap-2"
          >
            Explore All Courses <ArrowRight size={20} />
          </motion.button>
        </div>

        <div className="row g-4">
          {display.map((c, index) => {
            const cs = getCourseState(c, availability)
            const total = Number(c.registration_fee || 0) + Number(c.fee || 0)
            return (
              <div key={c.id} className="col-12 col-md-6 col-lg-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => navigate(`/courses/${c.id}`)}
                  className="card border-0 h-100 overflow-hidden cursor-pointer shadow-sm hover-shadow-lg transition-all p-4"
                  style={{ cursor: 'pointer' }}
                >
                  <div className="bg-primary-light p-3 rounded-4 text-primary shadow-sm mb-3 align-self-start">
                    <GraduationCap size={22} />
                  </div>
                  <h5 className="fw-bold text-main">{c.title}</h5>
                  <p className="text-muted small mb-3">{c.description?.slice(0, 100)}{c.description?.length > 100 ? '…' : ''}</p>
                  <div className="mt-auto d-flex align-items-center justify-content-between">
                    <span className="small text-muted d-flex align-items-center gap-1">
                      <Users size={14} /> {cs.state === 'open' ? `${cs.seatsLeft} seats` : cs.state}
                    </span>
                    <span className="small fw-bold text-primary">NGN {total.toLocaleString()}</span>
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
