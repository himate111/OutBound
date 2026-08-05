const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.get('/filter-options', asyncHandler(dashboardController.getFilterOptions));
router.get('/kpis', asyncHandler(dashboardController.getKpis));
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
