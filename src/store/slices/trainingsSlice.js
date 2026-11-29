import { createSlice } from '@reduxjs/toolkit'
import supabase from '../../utils/supabase'

const initialState = {
  trainings: [],
  courses: [],
  instructors: [],
  media: [],
  adVideos: [],
  availability: {},
  status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  lastFetched: null,
  error: null
}

const trainingsSlice = createSlice({
  name: 'trainings',
  initialState,
  reducers: {
    setLoading: (state) => {
      state.status = 'loading'
    },
    setTrainingsData: (state, action) => {
      state.status = 'succeeded'
      state.trainings = action.payload.trainings
      state.courses = action.payload.courses
      state.instructors = action.payload.instructors
      state.media = action.payload.media
      state.adVideos = action.payload.adVideos || []
      state.availability = action.payload.availability
      state.lastFetched = Date.now()
      state.error = null
    },
    setError: (state, action) => {
      state.status = 'failed'
      state.error = action.payload
    }
  }
})

export const { setLoading, setTrainingsData, setError } = trainingsSlice.actions

export const fetchTrainingsThunk = () => async (dispatch) => {
  dispatch(setLoading())
  try {
    const [tRes, cRes, iRes, mRes, aRes] = await Promise.all([
      supabase.from('latej_trainings').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      supabase.from('latej_courses').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      supabase.from('latej_course_instructors').select('*').order('sort_order', { ascending: true }),
      supabase.from('latej_training_media').select('*').order('sort_order', { ascending: true }),
      supabase.from('latej_training_ads').select('*').eq('is_active', true).order('sort_order', { ascending: true }).order('created_at', { ascending: true })
    ])

    if (tRes.error) throw tRes.error
    if (cRes.error) throw cRes.error

    const courses = cRes.data || []
    let availability = {}
    if (courses.length > 0) {
      const { data: avail, error: availErr } = await supabase.rpc('latej_course_availability', {
        p_course_ids: courses.map((c) => c.id)
      })
      if (availErr) throw availErr
      ;(avail || []).forEach((a) => { availability[a.course_id] = a })
    }

    dispatch(setTrainingsData({
      trainings: tRes.data || [],
      courses,
      instructors: iRes.data || [],
      media: mRes.data || [],
      // Ads are additive: a missing table (migration not yet applied) must not break the trainings feed
      adVideos: aRes.error ? [] : (aRes.data || []),
      availability
    }))
    if (aRes.error) console.warn('Training ads unavailable:', aRes.error.message)
  } catch (err) {
    dispatch(setError(err.message))
  }
}

export const selectAllTrainings = (state) => state.trainings.trainings
export const selectAllCourses = (state) => state.trainings.courses
export const selectTrainingsStatus = (state) => state.trainings.status
export const selectTrainingAdVideos = (state) => state.trainings.adVideos || []

export default trainingsSlice.reducer
