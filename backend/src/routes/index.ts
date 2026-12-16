import { Router } from 'express';
import attendanceRoutes from './attendance.routes';
import authRoutes from './auth.routes';
import candidateRoutes from './candidate.routes';
import dashboardRoutes from './dashboard.routes';
import employeeRoutes from './employee.routes';
import leaveRoutes from './leave.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'Vighnotech HRMS API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/candidates', candidateRoutes);
router.use('/employees', employeeRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/leaves', leaveRoutes);

export default router;
