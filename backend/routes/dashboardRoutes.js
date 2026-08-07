const express = require('express');
const multer = require('multer');
const dashboardController = require('../controllers/dashboardController');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (file.originalname.toLowerCase().endsWith('.csv')) {
      callback(null, true);
      return;
    }

    const error = new Error('Please choose a CSV file.');
    error.status = 400;
    callback(error);
  }
});

router.post(
  '/import-csv',
  upload.single('file'),
  asyncHandler(dashboardController.importCsv)
);

router.get('/filter-options', asyncHandler(dashboardController.getFilterOptions));
router.get('/kpis', asyncHandler(dashboardController.getKpis));
router.get('/executive-summary', asyncHandler(dashboardController.getExecutiveSummary));
router.get('/outcome-mix', asyncHandler(dashboardController.getOutcomeMix));
router.get('/calls-by-hour', asyncHandler(dashboardController.getCallsByHour));
router.get('/connected-by-hour', asyncHandler(dashboardController.getConnectedByHour));
router.get('/calls-by-shift', asyncHandler(dashboardController.getCallsByShift));
router.get('/top-agents', asyncHandler(dashboardController.getTopAgents));
router.get('/top-sub-dispositions', asyncHandler(dashboardController.getTopSubDispositions));

router.get(
  '/bottom-sub-dispositions',
  asyncHandler(
    dashboardController.getBottomSubDispositions
  )
);

router.get('/wasted-attempts', asyncHandler(dashboardController.getWastedAttempts));
router.get('/group-distribution', asyncHandler(dashboardController.getGroupDistribution));

router.get(
  '/calls-by-month',
  asyncHandler(
    dashboardController.getCallsByMonth
  )
);

router.get(
  '/calls-by-year',
  asyncHandler(
    dashboardController.getCallsByYear
  )
);

module.exports = router;
