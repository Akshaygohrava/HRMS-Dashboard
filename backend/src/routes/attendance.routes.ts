import { Router } from 'express';
import { attendanceController } from '../controllers/attendance.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  attendanceQuerySchema,
  updateAttendanceSchema,
  upsertAttendanceSchema,
} from '../validators/attendance.validator';

const router = Router();

router.use(authenticate);

router.get('/', validate({ query: attendanceQuerySchema }), attendanceController.list);
router.put('/', validate({ body: upsertAttendanceSchema }), attendanceController.upsert);
router.patch('/:id', validate({ body: updateAttendanceSchema }), attendanceController.updateById);

export default router;
