import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json',
  },
})

export const generateQuiz = (payload) => api.post('/api/generate-quiz', payload).then((response) => response.data)
export const generateLearningContent = (payload) => api.post('/api/generate-content', payload).then((response) => response.data)
export const submitTest = (payload) => api.post('/api/submit-test', payload).then((response) => response.data)
export const getProgress = (topic) =>
  api
    .get('/api/progress', {
      params: topic ? { topic } : {},
    })
    .then((response) => response.data)
export const evaluateAnswer = (payload) => api.post('/api/evaluate-answer', payload).then((response) => response.data)
export const generateStudyPlan = (payload) => api.post('/api/study-plan', payload).then((response) => response.data)
export const askTutor = (payload) => api.post('/api/ask-tutor', payload).then((response) => response.data)
export const getPerformanceSummary = (payload) => api.post('/api/performance-summary', payload).then((response) => response.data)
export const generateLearningFromDocument = (payload) => api.post('/api/document/learn', payload).then((response) => response.data)
export const askQuestionFromDocument = (payload) => api.post('/api/document/ask', payload).then((response) => response.data)

export default api
