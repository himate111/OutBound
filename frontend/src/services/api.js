import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 30000
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'Unable to reach the dashboard API.';

    return Promise.reject(new Error(message));
  }
);

const cleanParams = (params = {}) => Object.entries(params).reduce((accumulator, [key, value]) => {
  if (value !== undefined && value !== null && value !== '' && value !== 'All') {
    accumulator[key] = value;
  }

  return accumulator;
}, {});

const getData = async (path, params, options = {}) => {

    console.log('PATH:', path);
  console.log('PARAMS:', params);


  const response = await api.get(path, {
    params: cleanParams(params),
    ...options
  });

  return response.data.data;
};

export const dashboardApi = {
  importCsv: async (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/dashboard/import-csv', formData, {
      onUploadProgress: (event) => {
        if (event.total && onUploadProgress) {
          onUploadProgress(Math.round((event.loaded * 100) / event.total));
        }
      }
    });

    return response.data.data;
  },

  getFilterOptions: (filters) =>
    getData('/dashboard/filter-options', filters),

  getKpis: (filters) => getData('/dashboard/kpis', filters),
  getExecutiveSummary: (filters) =>
    getData('/dashboard/executive-summary', filters, {
      paramsSerializer: { indexes: null }
    }),
  getOutcomeMix: (filters) => getData('/dashboard/outcome-mix', filters),
  getCallsByHour: (filters) => getData('/dashboard/calls-by-hour', filters),
  getConnectedByHour: (filters) => getData('/dashboard/connected-by-hour', filters),
  getCallsByShift: (filters) => getData('/dashboard/calls-by-shift', filters),
  getTopAgents: (filters) => getData('/dashboard/top-agents', filters),
  
  getTopSubDispositions: (filters) =>
  getData('/dashboard/top-sub-dispositions', filters),

getBottomSubDispositions: (filters) =>
  getData('/dashboard/bottom-sub-dispositions', filters),

getWastedAttempts: (filters) =>
  getData('/dashboard/wasted-attempts', filters),

  getGroupDistribution: (filters) => getData('/dashboard/group-distribution', filters)
};
