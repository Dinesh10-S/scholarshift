import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ||
    'https://scholarshift-83hf.onrender.com/api',
  timeout: 210000
});

// Automatically attach the signed-in user's token.
api.interceptors.request.use(config => {
  const token = localStorage.getItem('scholarshift-token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Authentication
export async function registerUser(payload) {
  const { data } = await api.post('/auth/signup', payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post('/auth/login', payload);
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data.user;
}

export async function saveStudentProfile(profile) {
  const { data } = await api.put('/auth/profile', { profile });
  return data.user;
}

export async function getAnalysisHistory() {
  const { data } = await api.get('/analysis/history');
  return data.records || [];
}

// Existing health API
export async function checkHealth() {
  const { data } = await api.get('/health');
  return data;
}

// Existing analysis APIs
export async function runDemoAnalysis(profile) {
  const { data } = await api.post('/analysis/demo', profile);
  return data;
}

export async function runPolicyAnalysis({
  previousPdf,
  updatedPdf,
  scholarshipName,
  academicYear,
  studentProfile
}) {
  const formData = new FormData();

  formData.append('previousPdf', previousPdf);
  formData.append('updatedPdf', updatedPdf);
  formData.append('scholarshipName', scholarshipName);
  formData.append('academicYear', academicYear);
  formData.append(
    'studentProfile',
    JSON.stringify(studentProfile)
  );

  const { data } = await api.post(
    '/analysis',
    formData,
    { timeout: 210000 }
  );

  return data;
}

// Existing monitoring APIs
export async function runDemoSourceCheck() {
  const { data } = await api.post('/monitoring/demo-check');
  return data;
}

export async function getMonitoringStatus() {
  const { data } = await api.get('/monitoring/status');
  return data;
}

export async function runConfiguredMonitorCheck() {
  const { data } = await api.post('/monitoring/run-check');
  return data;
}

export async function getMonitoringCandidates() {
  const { data } = await api.get('/monitoring/candidates');
  return data.candidates || [];
}

export default api;