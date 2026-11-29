import React, { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { Card, Modal } from 'react-bootstrap'
import { FaPlayCircle } from 'react-icons/fa'
import { MdCancel } from 'react-icons/md'
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react'
import { selectTrainingAdVideos } from '../../store/slices/trainingsSlice'

/**
 * Mobile-first orientation: touch/narrow viewports open landscape-first
 * (video fills a phone screen better); desktop opens portrait-first.
 */
const getInitialPortrait = () => {
  if (typeof window === 'undefined') return true
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const narrowViewport = window.innerWidth < 768
  return !(coarsePointer || narrowViewport)
}

const MINI_HEIGHT_PORTRAIT = 360
const MINI_HEIGHT_LANDSCAPE = 180

/**
 * TrainingAdPlayer
 * Floating mini-player for admin-uploaded training ad videos.
 * Mirrors the scrap2style EventVideoPlayer chrome, re-themed to latej tokens.
 * Plays the library sequentially play-to-end in an infinite loop.
 * Mounted on the home and trainings routes; renders nothing when empty.
 */
const TrainingAdPlayer = ({ videos: videosProp = null }) => {
  const storeAds = useSelector(selectTrainingAdVideos)
  const navigate = useNavigate()
  const videos = videosProp ?? storeAds.map((a) => a.video_url).filter(Boolean)

  const [isOpen, setIsOpen] = useState(true)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPortrait, setIsPortrait] = useState(getInitialPortrait)
  const [isLoaded, setIsLoaded] = useState(false)
  const [showFullscreen, setShowFullscreen] = useState(false)
  const videoRef = useRef(null)

  const safeIndex = videos.length === 0 ? 0 : activeIndex % videos.length
  const nextIndex = videos.length === 0 ? 0 : (safeIndex + 1) % videos.length

  useEffect(() => {
    setIsLoaded(false)
    setActiveIndex((i) => (videos.length === 0 ? 0 : i % videos.length))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videos.length])

  useEffect(() => {
    if (videoRef.current && videos.length > 0) {
      videoRef.current.play().catch(() => {})
    }
  }, [safeIndex, videos.length])

  if (videos.length === 0) return null

  const MINI_HEIGHT = isPortrait ? MINI_HEIGHT_PORTRAIT : MINI_HEIGHT_LANDSCAPE
  const goTo = (i) => {
    setIsLoaded(false)
    setActiveIndex(((i % videos.length) + videos.length) % videos.length)
  }

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          className="shadow-lg position-fixed"
          style={{
            width: '60px',
            height: '60px',
            bottom: '30px',
            left: '30px',
            zIndex: 1500,
            opacity: 0.95,
            borderRadius: '20px',
            border: 'none',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--lt-earth-dark)',
            color: '#fff',
            cursor: 'pointer',
            fontFamily: 'var(--lt-font-body)'
          }}
          onClick={() => setIsOpen(true)}
          aria-label="Show training videos"
        >
          <FaPlayCircle size={28} />
        </button>
      )}

      {isOpen && (
        <Card
          className="shadow position-fixed"
          style={{
            width: isPortrait ? '220px' : '300px',
            bottom: '30px',
            left: '30px',
            zIndex: 1500,
            borderRadius: '12px',
            overflow: 'hidden',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            fontFamily: 'var(--lt-font-body)'
          }}
        >
          <div
            className="d-flex justify-content-between align-items-center px-2 py-1"
            style={{
              background: 'rgba(0,0,0,0.45)',
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              zIndex: 30
            }}
          >
            {/* Compact chrome buttons: explicit sizing escapes the theme's
                chunky global .btn override; matches scrap2style's btn-sm. */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setIsPortrait((p) => !p)
              }}
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 10px',
                borderRadius: '999px',
                border: 'none',
                background: '#fff',
                color: '#212529',
                cursor: 'pointer',
                lineHeight: 1.6
              }}
            >
              {isPortrait ? 'Landscape' : 'Portrait'}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setIsOpen(false)
              }}
              aria-label="Hide training videos"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '24px',
                height: '24px',
                borderRadius: '999px',
                border: 'none',
                background: '#fff',
                color: '#212529',
                cursor: 'pointer',
                padding: 0
              }}
            >
              <MdCancel size={15} />
            </button>
          </div>

          <div
            className="position-relative"
            style={{ height: `${MINI_HEIGHT}px`, background: 'var(--lt-earth-light)' }}
            onClick={() => setShowFullscreen(true)}
          >
            {!isLoaded && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  background: 'linear-gradient(110deg, #ececec 8%, #f5f5f5 18%, #ececec 33%)',
                  backgroundSize: '200% 100%',
                  animation: 'lt-ad-shimmer 1.5s infinite',
                  zIndex: 1
                }}
              />
            )}
            <video
              key={videos[safeIndex]}
              ref={videoRef}
              src={videos[safeIndex]}
              autoPlay
              muted
              playsInline
              preload="auto"
              loop={videos.length === 1}
              onEnded={() => goTo(safeIndex + 1)}
              onLoadedData={() => setIsLoaded(true)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: isLoaded ? 1 : 0,
                transition: 'opacity 0.5s ease',
                position: 'relative',
                zIndex: 2
              }}
            />
            {/* Preload the next video so chaining is gapless */}
            {videos.length > 1 && (
              <video src={videos[nextIndex]} muted playsInline preload="metadata" style={{ display: 'none' }} aria-hidden="true" />
            )}
          </div>
        </Card>
      )}

      <Modal show={showFullscreen} onHide={() => setShowFullscreen(false)} fullscreen centered contentClassName="bg-black border-0">
        <Modal.Header closeButton closeVariant="white" className="border-0" style={{ background: 'var(--lt-earth-dark)' }}>
          <div className="w-100 d-flex align-items-center gap-2" style={{ fontFamily: 'var(--lt-font-body)' }}>
            <span className="text-white fs-6 fw-bold">Latej Academy</span>
            <div className="flex-grow-1 d-flex justify-content-center">
              <button
                type="button"
                onClick={() => {
                  setShowFullscreen(false)
                  navigate('/trainings')
                }}
                style={{
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  padding: '8px 26px',
                  borderRadius: '999px',
                  border: '2px solid #fff',
                  background: 'var(--lt-gold)',
                  color: '#2A1A12',
                  cursor: 'pointer',
                  lineHeight: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.35)'
                }}
              >
                Explore Trainings <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </Modal.Header>
        <Modal.Body className="d-flex align-items-center justify-content-center gap-2 bg-black p-2">
          {videos.length > 1 && (
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1)}
              aria-label="Previous video"
              style={{
                width: '44px',
                height: '44px',
                flexShrink: 0,
                borderRadius: '50%',
                border: 'none',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#fff',
                color: '#212529',
                cursor: 'pointer'
              }}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <video
            key={`full-${videos[safeIndex]}`}
            src={videos[safeIndex]}
            autoPlay
            controls
            playsInline
            preload="auto"
            loop={videos.length === 1}
            onEnded={() => goTo(safeIndex + 1)}
            style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: '12px' }}
          />
          {videos.length > 1 && (
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              aria-label="Next video"
              style={{
                width: '44px',
                height: '44px',
                flexShrink: 0,
                borderRadius: '50%',
                border: 'none',
                padding: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#fff',
                color: '#212529',
                cursor: 'pointer'
              }}
            >
              <ChevronRight size={20} />
            </button>
          )}
        </Modal.Body>
      </Modal>

      <style>{`
        @keyframes lt-ad-shimmer {
          to {
            background-position-x: -200%;
          }
        }
      `}</style>
    </>
  )
}

export default TrainingAdPlayer
